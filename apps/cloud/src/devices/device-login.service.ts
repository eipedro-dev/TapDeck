import { Injectable } from '@nestjs/common';
import { ApiException } from '@tapdeck/server-common';
import {
  type Account,
  buildLoginQr,
  DEVICE_LOGIN_TTL_MS,
  type DeviceLogin,
  type MobileClaimInput,
  type MobileLoginInput,
  type MobileSession,
} from '@tapdeck/shared';
import { AccountsService } from '../accounts/accounts.service';
import { SessionsService } from '../accounts/sessions.service';
import { OneTimeCodes } from '../common/one-time-codes';
import { DevicesService } from './devices.service';

/** Entrada pelo celular: com o QR mostrado na web ou com e-mail e senha. */
@Injectable()
export class DeviceLoginService {
  private readonly codes = new OneTimeCodes<{ userId: string }>(
    DEVICE_LOGIN_TTL_MS,
  );

  constructor(
    private readonly accounts: AccountsService,
    private readonly devices: DevicesService,
    private readonly sessions: SessionsService,
  ) {}

  /** O código só aparece dentro do QR. */
  createQr(userId: string): DeviceLogin {
    const { code, expiresAt } = this.codes.create({ userId });
    return { qrPayload: buildLoginQr(code), expiresAt };
  }

  async claim({ code, deviceName }: MobileClaimInput): Promise<MobileSession> {
    const owner = this.codes.take(code);
    if (!owner) {
      throw new ApiException('PAIRING_INVALID', 'Invalid or expired code');
    }
    return this.enter(await this.accounts.get(owner.userId), deviceName);
  }

  async login(ip: string, input: MobileLoginInput): Promise<MobileSession> {
    return this.enter(await this.accounts.verify(ip, input), input.deviceName);
  }

  private async enter(
    account: Account,
    deviceName: string,
  ): Promise<MobileSession> {
    const device = await this.devices.register(account.id, deviceName);
    const tokens = await this.sessions.open(account.id, device.id);
    return { ...tokens, account, device };
  }
}

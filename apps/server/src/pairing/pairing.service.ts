import { Injectable, Logger } from '@nestjs/common';
import {
  PAIRING_TTL_MS,
  type PairingClaimInput,
  type PairingClaimResult,
} from '@tapdeck/shared';
import { ApiException } from '../common/api-exception';
import { createSecret, hashSecret, matchesHash } from '../common/secrets';
import { serverName } from '../config/config';
import { DevicesService } from '../devices/devices.service';

const CODE_BYTES = 16;

/** Uma sessão de pareamento por vez, de uso único. Só existe em memória. */
@Injectable()
export class PairingService {
  private readonly logger = new Logger(PairingService.name);
  private session: { codeHash: string; expiresAt: number } | null = null;

  constructor(private readonly devices: DevicesService) {}

  /** Gera um código novo e invalida o anterior. */
  createSession(): { code: string; expiresAt: number } {
    const code = createSecret(CODE_BYTES);
    const expiresAt = Date.now() + PAIRING_TTL_MS;
    this.session = { codeHash: hashSecret(code), expiresAt };
    return { code, expiresAt };
  }

  claim({ code, deviceName }: PairingClaimInput): PairingClaimResult {
    if (!this.session || !matchesHash(code, this.session.codeHash)) {
      throw new ApiException('PAIRING_INVALID', 'Invalid pairing code');
    }
    const { expiresAt } = this.session;
    if (Date.now() >= expiresAt) {
      throw new ApiException('PAIRING_EXPIRED', 'Pairing code expired');
    }
    this.session = null;
    const { device, token } = this.devices.register(deviceName);
    this.logger.log(`Aparelho pareado: ${device.name}`);
    return { deviceId: device.id, token, serverName: serverName() };
  }
}

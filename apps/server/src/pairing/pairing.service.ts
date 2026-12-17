import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  buildPairingUrl,
  PAIRING_TTL_MS,
  type PairingClaimInput,
  type PairingClaimResult,
  type PairingSession,
} from '@tapdeck/shared';
import { ApiException } from '../common/api-exception';
import { createSecret, hashSecret, matchesHash } from '../common/secrets';
import { APP_CONFIG, type AppConfig, serverName } from '../config/config';
import { DevicesService } from '../devices/devices.service';
import { announcedHosts } from './lan-address';

const CODE_BYTES = 16;

/** Uma sessão de pareamento por vez, de uso único. Só existe em memória. */
@Injectable()
export class PairingService {
  private readonly logger = new Logger(PairingService.name);
  private session: { codeHash: string; expiresAt: number } | null = null;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly devices: DevicesService,
  ) {}

  /** Gera um código novo e invalida o anterior. O código só aparece dentro do `qrPayload`. */
  createSession(): PairingSession {
    const [host] = announcedHosts(this.config);
    if (!host) throw new ApiException('CONFLICT', 'No local network found');
    const { port } = this.config;
    const code = createSecret(CODE_BYTES);
    const expiresAt = Date.now() + PAIRING_TTL_MS;
    this.session = { codeHash: hashSecret(code), expiresAt };
    const qrPayload = buildPairingUrl({ host, port, code });
    return { qrPayload, host, port, expiresAt };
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
    const { id, token } = this.devices.register(deviceName);
    this.logger.log(`Aparelho pareado: ${deviceName}`);
    return { deviceId: id, token, serverName: serverName() };
  }
}

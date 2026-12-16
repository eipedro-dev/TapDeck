import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { createSecret, hashSecret, matchesHash } from '../common/secrets';
import { DeviceRepository, type StoredDevice } from './device.repository';

const TOKEN_BYTES = 32;

@Injectable()
export class DevicesService {
  constructor(private readonly repository: DeviceRepository) {}

  /** Cria o aparelho. O token só existe aqui: no disco fica o hash. */
  register(name: string): { device: StoredDevice; token: string } {
    const token = createSecret(TOKEN_BYTES);
    const device = {
      id: randomUUID(),
      name,
      tokenHash: hashSecret(token),
      createdAt: Date.now(),
    };
    this.repository.add(device);
    return { device, token };
  }

  authenticate(token: string): StoredDevice | undefined {
    return this.repository
      .list()
      .find((device) => matchesHash(token, device.tokenHash));
  }
}

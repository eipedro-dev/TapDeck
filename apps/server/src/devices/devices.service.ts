import { Inject, Injectable } from '@nestjs/common';
import type { Device, DevicePresence } from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import { Subject } from 'rxjs';
import { ApiException } from '../common/api-exception';
import { createSecret, hashSecret } from '../common/secrets';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { DeviceRepository, type StoredDevice } from './device.repository';
import { importLegacyDevices } from './legacy-devices';

const TOKEN_BYTES = 32;

@Injectable()
export class DevicesService {
  readonly presence = new Subject<DevicePresence>();
  /** O id do aparelho revogado, para a conexão dele cair na hora. */
  readonly revoked = new Subject<string>();
  /** Conexões abertas por aparelho: na reconexão, a nova pode chegar antes de a antiga cair. */
  private readonly connections = new Map<string, number>();

  constructor(
    private readonly repository: DeviceRepository,
    @Inject(APP_CONFIG) config: AppConfig,
  ) {
    importLegacyDevices(config.dataDir, (devices) =>
      repository.add(...devices),
    );
  }

  /** Cria o aparelho. O token só existe aqui: no banco fica o hash. */
  register(name: string): { id: string; token: string } {
    const id = randomUUID();
    const token = createSecret(TOKEN_BYTES);
    this.repository.add({
      id,
      name,
      tokenHash: hashSecret(token),
      createdAt: Date.now(),
    });
    return { id, token };
  }

  authenticate(token: string): StoredDevice | undefined {
    return this.repository.findByTokenHash(hashSecret(token));
  }

  list(): Device[] {
    return this.repository.list().map((device) => this.toDevice(device));
  }

  rename(id: string, name: string): Device {
    this.require(id);
    this.repository.update(id, { name });
    return this.toDevice(this.require(id));
  }

  revoke(id: string): void {
    this.require(id);
    this.repository.update(id, { revokedAt: Date.now() });
    this.revoked.next(id);
  }

  connected(deviceId: string): void {
    this.setConnections(deviceId, +1);
  }

  disconnected(deviceId: string): void {
    this.setConnections(deviceId, -1);
  }

  private setConnections(deviceId: string, change: 1 | -1): void {
    const open = (this.connections.get(deviceId) ?? 0) + change;
    if (open > 0) this.connections.set(deviceId, open);
    else this.connections.delete(deviceId);

    const lastSeenAt = Date.now();
    this.repository.update(deviceId, { lastSeenAt });
    this.presence.next({ deviceId, online: open > 0, lastSeenAt });
  }

  private toDevice({ id, name, createdAt, lastSeenAt }: StoredDevice): Device {
    const online = this.connections.has(id);
    return { id, name, createdAt, lastSeenAt, online };
  }

  private require(id: string): StoredDevice {
    const device = this.repository.find(id);
    if (!device) throw new ApiException('NOT_FOUND', 'Unknown device');
    return device;
  }
}

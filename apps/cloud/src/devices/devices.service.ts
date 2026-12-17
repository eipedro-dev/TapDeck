import { Injectable } from '@nestjs/common';
import { ApiException, createSecret, hashSecret } from '@tapdeck/server-common';
import type { AuthorizedDevice, Device, DevicePresence } from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import { Subject } from 'rxjs';
import { SessionsService } from '../accounts/sessions.service';
import { KeyedQueue } from '../common/keyed-queue';
import { DeviceRepository, type StoredDevice } from './device.repository';

const TOKEN_BYTES = 32;
const MAX_DEVICES = 20;

/** Os celulares de cada conta. O PC recebe a lista com o hash do token de cada um. */
@Injectable()
export class DevicesService {
  readonly presence = new Subject<DevicePresence & { userId: string }>();
  /** A lista mudou: os PCs da conta precisam buscar de novo. */
  readonly changed = new Subject<{ userId: string }>();
  /** Celulares conectados a cada PC agora, como o próprio PC contou. */
  private readonly connected = new Map<string, Set<string>>();
  private readonly queue = new KeyedQueue();

  constructor(
    private readonly repository: DeviceRepository,
    private readonly sessions: SessionsService,
  ) {}

  /** Cria o aparelho. O token só existe aqui: no banco fica o hash. */
  async register(
    userId: string,
    name: string,
  ): Promise<{ id: string; token: string }> {
    if ((await this.repository.count(userId)) >= MAX_DEVICES) {
      throw new ApiException('CONFLICT', 'Too many devices');
    }
    const id = randomUUID();
    const token = createSecret(TOKEN_BYTES);
    await this.repository.insert({
      id,
      userId,
      name,
      tokenHash: hashSecret(token),
      createdAt: Date.now(),
    });
    this.changed.next({ userId });
    return { id, token };
  }

  async list(userId: string): Promise<Device[]> {
    const devices = await this.repository.list(userId);
    return devices.map((device) => this.toDevice(device));
  }

  /** O que o PC precisa para reconhecer cada celular. */
  async listAuthorized(userId: string): Promise<AuthorizedDevice[]> {
    const devices = await this.repository.list(userId);
    return devices.map(({ id, name, tokenHash }) => ({ id, name, tokenHash }));
  }

  async rename(userId: string, id: string, name: string): Promise<Device> {
    const [device] = await this.repository.update(userId, [id], { name });
    if (!device) throw new ApiException('NOT_FOUND', 'Unknown device');
    this.changed.next({ userId });
    return this.toDevice(device);
  }

  /** O celular sai da conta e cai dos PCs assim que eles souberem. */
  async revoke(userId: string, id: string): Promise<void> {
    const revokedAt = Date.now();
    const [device] = await this.repository.update(userId, [id], { revokedAt });
    if (!device) throw new ApiException('NOT_FOUND', 'Unknown device');
    await this.sessions.endOfDevice(userId, id);
    this.changed.next({ userId });
  }

  /** O PC conta quais celulares estão conectados a ele. Só valem os da própria conta. */
  setConnected(
    userId: string,
    pcId: string,
    deviceIds: string[],
  ): Promise<void> {
    // Um aviso por vez: conectar e cair em seguida não podem trocar de ordem.
    return this.queue.run(pcId, async () => {
      const before = this.connected.get(pcId) ?? new Set<string>();
      const after = new Set(deviceIds);
      const changed = [
        ...[...before].filter((id) => !after.has(id)),
        ...[...after].filter((id) => !before.has(id)),
      ];
      if (changed.length === 0) return;

      const lastSeenAt = Date.now();
      const known = await this.repository.update(userId, changed, {
        lastSeenAt,
      });
      const ids = new Set(known.map(({ id }) => id));
      const valid = deviceIds.filter((id) => ids.has(id) || before.has(id));
      if (valid.length > 0) this.connected.set(pcId, new Set(valid));
      else this.connected.delete(pcId);
      for (const deviceId of ids) {
        const online = this.isOnline(deviceId);
        this.presence.next({ userId, deviceId, online, lastSeenAt });
      }
    });
  }

  private isOnline(id: string): boolean {
    return [...this.connected.values()].some((ids) => ids.has(id));
  }

  private toDevice({ id, name, createdAt, lastSeenAt }: StoredDevice): Device {
    return { id, name, createdAt, lastSeenAt, online: this.isOnline(id) };
  }
}

import { Injectable } from '@nestjs/common';
import { ApiException, createSecret, hashSecret } from '@tapdeck/server-common';
import type { Pc, PcPresence, PcStatus } from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import { Subject } from 'rxjs';
import { Presence } from '../common/presence';
import { PcRepository, type StoredPc } from './pc.repository';

const TOKEN_BYTES = 32;
const MAX_PCS = 10;

/** Os PCs vinculados a cada conta e quais estão conectados agora. */
@Injectable()
export class PcsService {
  readonly presence = new Subject<PcPresence & { userId: string }>();
  /** PC novo ou nome trocado. */
  readonly changed = new Subject<{ userId: string }>();
  readonly unlinked = new Subject<{ userId: string; pcId: string }>();
  private readonly connections = new Presence();

  constructor(private readonly repository: PcRepository) {}

  /** Cria o PC. O token só existe aqui: no banco fica o hash. */
  async register(
    userId: string,
    name: string,
  ): Promise<{ id: string; token: string }> {
    if ((await this.repository.count(userId)) >= MAX_PCS) {
      throw new ApiException('CONFLICT', 'Too many PCs');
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

  async authenticate(token: string | undefined): Promise<StoredPc | undefined> {
    return token
      ? this.repository.findByTokenHash(hashSecret(token))
      : undefined;
  }

  async list(userId: string): Promise<Pc[]> {
    return (await this.repository.list(userId)).map((pc) => this.toPc(pc));
  }

  async rename(userId: string, id: string, name: string): Promise<Pc> {
    const pc = await this.repository.update(userId, id, { name });
    if (!pc) throw new ApiException('NOT_FOUND', 'Unknown PC');
    this.changed.next({ userId });
    return this.toPc(pc);
  }

  /** O PC perde o acesso e apaga a cópia do deck assim que souber. */
  async unlink(userId: string, id: string): Promise<void> {
    if (!(await this.repository.delete(userId, id))) {
      throw new ApiException('NOT_FOUND', 'Unknown PC');
    }
    this.unlinked.next({ userId, pcId: id });
  }

  isOnline(id: string): boolean {
    return this.connections.has(id);
  }

  async connected({ userId, id }: StoredPc): Promise<void> {
    this.connections.add(id);
    await this.seen(userId, id);
  }

  async disconnected({ userId, id }: StoredPc): Promise<void> {
    this.connections.remove(id);
    await this.seen(userId, id);
  }

  /** Onde o celular encontra este PC na rede local. */
  setStatus({ userId, id }: StoredPc, status: PcStatus): Promise<void> {
    return this.seen(userId, id, status);
  }

  private async seen(
    userId: string,
    pcId: string,
    status?: PcStatus,
  ): Promise<void> {
    const lastSeenAt = Date.now();
    await this.repository.update(userId, pcId, { lastSeenAt, ...status });
    const online = this.isOnline(pcId);
    this.presence.next({ userId, pcId, online, lastSeenAt });
  }

  private toPc({
    tokenHash: _tokenHash,
    userId: _userId,
    ...pc
  }: StoredPc): Pc {
    return { ...pc, online: this.isOnline(pc.id) };
  }
}

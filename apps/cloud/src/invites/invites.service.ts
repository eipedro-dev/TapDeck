import { Inject, Injectable } from '@nestjs/common';
import { ApiException, createSecret, hashSecret } from '@tapdeck/server-common';
import {
  buildCloudLink,
  type CreatedInvite,
  type Invite,
  INVITE_TTL_MS,
} from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import { APP_CONFIG, type AppConfig } from '../config/config';
import { InviteRepository, type StoredInvite } from './invite.repository';

const CODE_BYTES = 16;

/** Quem pode se cadastrar: um link por pessoa, criado pelo administrador. */
@Injectable()
export class InvitesService {
  constructor(
    private readonly repository: InviteRepository,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  list(): Promise<Invite[]> {
    return this.repository.list();
  }

  /** O link com o código só existe aqui: no banco fica o hash. */
  async create(createdBy: string): Promise<CreatedInvite> {
    const id = randomUUID();
    const code = createSecret(CODE_BYTES);
    const createdAt = Date.now();
    const expiresAt = createdAt + INVITE_TTL_MS;
    await this.repository.insert({
      id,
      createdBy,
      codeHash: hashSecret(code),
      createdAt,
      expiresAt,
    });
    const url = buildCloudLink(this.config.origin, 'invite', code);
    return { id, createdAt, expiresAt, usedBy: null, url };
  }

  findOpen(code: string): Promise<StoredInvite | undefined> {
    return this.repository.findOpen(hashSecret(code));
  }

  /** Comando para gravar junto com a conta nova. */
  markUsed(id: string, usedBy: string) {
    return this.repository.markUsed(id, usedBy);
  }

  async cancel(id: string): Promise<void> {
    if (!(await this.repository.delete(id))) {
      throw new ApiException('NOT_FOUND', 'Unknown or used invite');
    }
  }
}

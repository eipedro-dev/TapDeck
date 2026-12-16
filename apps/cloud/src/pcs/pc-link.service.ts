import { Injectable } from '@nestjs/common';
import { ApiException, createSecret, hashSecret } from '@tapdeck/server-common';
import {
  PC_LINK_ALPHABET,
  PC_LINK_TTL_MS,
  type PcLinkResult,
  type PendingPcLink,
  type StartedPcLink,
} from '@tapdeck/shared';
import { randomInt } from 'node:crypto';
import { PcsService } from './pcs.service';

const SECRET_BYTES = 32;

interface Pending extends PendingPcLink {
  code: string;
  /** Quem aprovou, com o nome para o PC mostrar. */
  approvedBy?: { userId: string; name: string };
}

/**
 * Liga um PC a uma conta sem digitar a senha nele: o PC mostra um código, a pessoa confere e
 * aprova na web, já com a conta aberta, e o PC busca o token. Só em memória.
 */
@Injectable()
export class PcLinkService {
  /** Por hash do segredo, que só o PC conhece. */
  private readonly pending = new Map<string, Pending>();

  constructor(private readonly pcs: PcsService) {}

  start(name: string): StartedPcLink {
    this.forgetExpired();
    const code = createLinkCode();
    const secret = createSecret(SECRET_BYTES);
    const expiresAt = Date.now() + PC_LINK_TTL_MS;
    this.pending.set(hashSecret(secret), { name, code, expiresAt });
    return { code, secret, expiresAt };
  }

  find(code: string): PendingPcLink {
    const { name, expiresAt } = this.require(code);
    return { name, expiresAt };
  }

  approve(account: { userId: string; name: string }, code: string): void {
    this.require(code).approvedBy = account;
  }

  /** O PC pergunta de tempos em tempos. O token é entregue uma única vez. */
  async claim(secret: string): Promise<PcLinkResult> {
    this.forgetExpired();
    const key = hashSecret(secret);
    const link = this.pending.get(key);
    if (!link) throw new ApiException('PAIRING_EXPIRED', 'Link code expired');
    if (!link.approvedBy) return { status: 'pending' };

    this.pending.delete(key);
    const { userId, name } = link.approvedBy;
    const { id, token } = await this.pcs.register(userId, link.name);
    return { status: 'linked', pcId: id, token, accountName: name };
  }

  /** Já aprovado também não vale: outra conta não pode ficar com o PC. */
  private require(code: string): Pending {
    this.forgetExpired();
    for (const link of this.pending.values()) {
      if (link.code === code && !link.approvedBy) return link;
    }
    throw new ApiException('PAIRING_INVALID', 'Invalid link code');
  }

  private forgetExpired(): void {
    const now = Date.now();
    for (const [key, { expiresAt }] of this.pending) {
      if (expiresAt <= now) this.pending.delete(key);
    }
  }
}

function createLinkCode(): string {
  const part = () =>
    Array.from(
      { length: 4 },
      () => PC_LINK_ALPHABET[randomInt(PC_LINK_ALPHABET.length)],
    ).join('');
  return `${part()}-${part()}`;
}

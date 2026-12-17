import { Injectable, Logger } from '@nestjs/common';
import {
  ApiException,
  createSecret,
  hashSecret,
  matchesHash,
} from '@tapdeck/server-common';
import type { SessionTokens } from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import { Subject } from 'rxjs';
import type { SessionInfo } from '../common/access';
import { ACCESS_TTL_MS, AccessTokens } from './access-token';
import { SessionRepository } from './session.repository';

const DAY_MS = 24 * 60 * 60_000;
/** Sem uso por este tempo, pede a senha de novo. */
export const SESSION_TTL_MS = { web: 30 * DAY_MS, mobile: 90 * DAY_MS };
const REFRESH_BYTES = 32;
/** Abas abertas juntas enviam o mesmo refresh ao mesmo tempo: todas recebem a mesma resposta. */
export const REFRESH_GRACE_MS = 30_000;

export interface SessionsEnded {
  userId: string;
  sessionIds: string[];
}
interface Rotation {
  session: SessionInfo;
  refreshToken: string;
}

const kindOf = (deviceId: string | null): SessionInfo['kind'] =>
  deviceId === null ? 'web' : 'mobile';
const invalid = () => new ApiException('UNAUTHORIZED', 'Session ended');

/**
 * Sessões do navegador e do celular. Cada uma tem um acesso curto (JWT) e um refresh que troca a
 * cada uso, no formato `sessão.segredo`.
 */
@Injectable()
export class SessionsService {
  /** Sessões que deixaram de valer, para as conexões delas caírem na hora. */
  readonly ended = new Subject<SessionsEnded>();
  private readonly logger = new Logger(SessionsService.name);
  /** O JWT não consulta o banco: sem isto, ele valeria até vencer mesmo depois de sair. */
  private readonly refused = new Map<string, number>();
  private readonly rotations = new Map<
    string,
    { result: Promise<Rotation>; expiresAt: number }
  >();

  constructor(
    private readonly repository: SessionRepository,
    private readonly tokens: AccessTokens,
  ) {}

  async open(
    userId: string,
    deviceId: string | null = null,
  ): Promise<SessionTokens> {
    const kind = kindOf(deviceId);
    const id = randomUUID();
    const secret = createSecret(REFRESH_BYTES);
    const now = Date.now();
    await this.repository.forgetExpired();
    await this.repository.insert({
      id,
      userId,
      deviceId,
      refreshHash: hashSecret(secret),
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS[kind],
    });
    return {
      accessToken: await this.tokens.sign({ userId, sessionId: id, kind }),
      refreshToken: `${id}.${secret}`,
    };
  }

  async authenticate(accessToken: string): Promise<SessionInfo | undefined> {
    const session = await this.tokens.read(accessToken);
    return session && !this.isRefused(session.sessionId) ? session : undefined;
  }

  async refresh(
    refreshToken: string,
    kind: SessionInfo['kind'],
  ): Promise<SessionTokens> {
    const { session, refreshToken: next } = await this.rotateOnce(
      refreshToken,
      kind,
    );
    if (this.isRefused(session.sessionId)) throw invalid();
    return {
      accessToken: await this.tokens.sign(session),
      refreshToken: next,
    };
  }

  async end({ userId, sessionId }: SessionInfo): Promise<void> {
    this.announce(userId, await this.repository.end(sessionId));
  }

  async endOfDevice(userId: string, deviceId: string): Promise<void> {
    this.announce(userId, await this.repository.endOfDevice(deviceId));
  }

  /** Encerra todas, menos a de quem pediu. */
  async endOthers(userId: string, keepId?: string): Promise<void> {
    this.announce(userId, await this.repository.endOthers(userId, keepId));
  }

  private rotateOnce(
    refreshToken: string,
    kind: SessionInfo['kind'],
  ): Promise<Rotation> {
    const now = Date.now();
    for (const [key, { expiresAt }] of this.rotations) {
      if (expiresAt <= now) this.rotations.delete(key);
    }
    const key = hashSecret(refreshToken);
    const recent = this.rotations.get(key);
    if (recent) return recent.result;

    // Guarda a promessa antes de qualquer espera: dois pedidos juntos caem na mesma troca.
    const result = this.rotate(refreshToken, kind);
    this.rotations.set(key, { result, expiresAt: now + REFRESH_GRACE_MS });
    result.catch(() => this.rotations.delete(key));
    return result;
  }

  private async rotate(
    refreshToken: string,
    kind: SessionInfo['kind'],
  ): Promise<Rotation> {
    const [id = '', secret = ''] = refreshToken.split('.');
    const stored = await this.repository.find(id);
    if (!stored || kindOf(stored.deviceId) !== kind) throw invalid();

    const { userId } = stored;
    const next = createSecret(REFRESH_BYTES);
    const rotated =
      matchesHash(secret, stored.refreshHash) &&
      (await this.repository.rotate(stored, {
        refreshHash: hashSecret(next),
        expiresAt: Date.now() + SESSION_TTL_MS[kind],
      }));
    if (!rotated) {
      // Um refresh já trocado voltou: alguém tem uma cópia. Como não dá para saber quem é o dono,
      // a sessão acaba para os dois.
      this.logger.warn('Refresh reutilizado: sessão encerrada');
      await this.end({ userId, sessionId: id, kind });
      throw invalid();
    }
    return {
      session: { userId, sessionId: id, kind },
      refreshToken: `${id}.${next}`,
    };
  }

  private announce(userId: string, sessionIds: string[]): void {
    if (sessionIds.length === 0) return;
    const now = Date.now();
    for (const [id, until] of this.refused) {
      if (until <= now) this.refused.delete(id);
    }
    for (const id of sessionIds) this.refused.set(id, now + ACCESS_TTL_MS);
    this.ended.next({ userId, sessionIds });
  }

  private isRefused(sessionId: string): boolean {
    return (this.refused.get(sessionId) ?? 0) > Date.now();
  }
}

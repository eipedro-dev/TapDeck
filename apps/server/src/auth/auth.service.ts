import { Inject, Injectable } from '@nestjs/common';
import type { ChangePinInput } from '@tapdeck/shared';
import { and, eq, gt, lte } from 'drizzle-orm';
import { Subject } from 'rxjs';
import { ApiException } from '../common/api-exception';
import { createSecret, hashSecret } from '../common/secrets';
import {
  type AppDatabase,
  DATABASE,
  readSetting,
  writeSetting,
} from '../database/database';
import { adminSessions, settings } from '../database/schema';
import { AttemptLock } from './attempt-lock';
import { hashPin, matchesPin } from './pin-hash';

export const SESSION_TTL_MS = 30 * 24 * 60 * 60_000;
const TOKEN_BYTES = 32;

/**
 * De onde vem a tentativa. Os erros da rede contam juntos, seja qual for o IP, e nunca bloqueiam
 * quem está no próprio PC.
 */
export type LoginSource = 'this-pc' | 'network';

@Injectable()
export class AuthService {
  /** Avisa quando uma sessão deixa de valer (sair, trocar o PIN). */
  readonly sessionsEnded = new Subject<void>();
  private readonly lock = new AttemptLock();

  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  isConfigured(): boolean {
    return readSetting(this.db, 'admin_pin_hash') !== undefined;
  }

  /** Define o primeiro PIN e já abre a sessão. Devolve o token do cookie. */
  async setupPin(pin: string): Promise<string> {
    const value = await hashPin(pin);
    const { changes } = this.db
      .insert(settings)
      .values({ key: 'admin_pin_hash', value })
      .onConflictDoNothing()
      .run();
    if (changes === 0) throw new ApiException('CONFLICT', 'PIN already set');
    return this.openSession();
  }

  async login(pin: string, source: LoginSource): Promise<string> {
    await this.verifyPin(pin, source);
    return this.openSession();
  }

  /** Encerra todas as sessões, menos a nova, que fica com quem trocou. */
  async changePin(
    { currentPin, newPin }: ChangePinInput,
    source: LoginSource,
  ): Promise<string> {
    await this.verifyPin(currentPin, source);
    const value = await hashPin(newPin);
    const token = this.db.transaction((tx) => {
      writeSetting(tx, 'admin_pin_hash', value);
      tx.delete(adminSessions).run();
      return this.openSession();
    });
    this.sessionsEnded.next();
    return token;
  }

  logout(token: string): void {
    this.db
      .delete(adminSessions)
      .where(eq(adminSessions.tokenHash, hashSecret(token)))
      .run();
    this.sessionsEnded.next();
  }

  isValidSession(token: string | undefined): boolean {
    if (!token) return false;
    const session = this.db
      .select({ expiresAt: adminSessions.expiresAt })
      .from(adminSessions)
      .where(
        and(
          eq(adminSessions.tokenHash, hashSecret(token)),
          gt(adminSessions.expiresAt, Date.now()),
        ),
      )
      .get();
    return session !== undefined;
  }

  private async verifyPin(pin: string, source: LoginSource): Promise<void> {
    const stored = readSetting(this.db, 'admin_pin_hash');
    if (!stored) throw new ApiException('CONFLICT', 'PIN not set');
    const waitMs = this.lock.begin(source);
    if (waitMs > 0) {
      throw new ApiException('RATE_LIMITED', 'Too many attempts', {
        retryAfterSeconds: Math.ceil(waitMs / 1000),
      });
    }
    if (!(await matchesPin(pin, stored))) {
      throw new ApiException('UNAUTHORIZED', 'Wrong PIN');
    }
    this.lock.succeed(source);
  }

  private openSession(): string {
    const now = Date.now();
    const token = createSecret(TOKEN_BYTES);
    this.db
      .delete(adminSessions)
      .where(lte(adminSessions.expiresAt, now))
      .run();
    this.db
      .insert(adminSessions)
      .values({
        tokenHash: hashSecret(token),
        createdAt: now,
        expiresAt: now + SESSION_TTL_MS,
      })
      .run();
    return token;
  }
}

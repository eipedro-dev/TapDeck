import { Inject, Injectable } from '@nestjs/common';
import { and, eq, gt, inArray, lte, ne, type SQL } from 'drizzle-orm';
import { type AppDatabase, DATABASE } from '../database/database';
import { devices, sessions } from '../database/schema';

export type StoredSession = typeof sessions.$inferSelect;

/** Sessões abertas. O celular e a sessão dele saem juntos: sem uma, o outro não vale. */
@Injectable()
export class SessionRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  insert(session: StoredSession) {
    return this.db.insert(sessions).values(session);
  }

  async find(id: string): Promise<StoredSession | undefined> {
    const [session] = await this.db
      .select()
      .from(sessions)
      .where(and(eq(sessions.id, id), gt(sessions.expiresAt, Date.now())));
    return session;
  }

  /** Só troca se o refresh ainda for o esperado. Devolve se trocou. */
  async rotate(
    { id, refreshHash }: StoredSession,
    next: Pick<StoredSession, 'refreshHash' | 'expiresAt'>,
  ): Promise<boolean> {
    const { rowsAffected } = await this.db
      .update(sessions)
      .set(next)
      .where(and(eq(sessions.id, id), eq(sessions.refreshHash, refreshHash)));
    return rowsAffected === 1;
  }

  end(id: string): Promise<string[]> {
    return this.delete(eq(sessions.id, id));
  }

  endOfDevice(deviceId: string): Promise<string[]> {
    return this.delete(eq(sessions.deviceId, deviceId));
  }

  endOthers(userId: string, keepId?: string): Promise<string[]> {
    return this.delete(
      and(
        eq(sessions.userId, userId),
        keepId === undefined ? undefined : ne(sessions.id, keepId),
      ),
    );
  }

  /**
   * Esquece as vencidas. O celular continua valendo no PC: ele pode passar meses sem precisar da
   * nuvem.
   */
  async forgetExpired(): Promise<void> {
    await this.db.delete(sessions).where(lte(sessions.expiresAt, Date.now()));
  }

  private async delete(condition: SQL | undefined): Promise<string[]> {
    const ending = this.db
      .select({ id: sessions.deviceId })
      .from(sessions)
      .where(condition);
    const [, ended] = await this.db.batch([
      this.db
        .update(devices)
        .set({ revokedAt: Date.now() })
        .where(inArray(devices.id, ending)),
      this.db.delete(sessions).where(condition).returning({ id: sessions.id }),
    ]);
    return ended.map(({ id }) => id);
  }
}

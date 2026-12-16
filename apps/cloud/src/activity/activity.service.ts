import { Inject, Injectable } from '@nestjs/common';
import type { ActivityEntry, ActivityPage, PcActivity } from '@tapdeck/shared';
import { and, desc, eq, gte, lt } from 'drizzle-orm';
import { Subject } from 'rxjs';
import { type AppDatabase, DATABASE } from '../database/database';
import { actionLogs, devices } from '../database/schema';

const RETENTION_MS = 30 * 24 * 60 * 60_000;

interface ListOptions {
  /** O id do último item já visto: a lista continua depois dele. */
  cursor?: number;
  limit: number;
}

/** Histórico dos toques, por 30 dias. Guarda o nome do botão, nunca o conteúdo da ação. */
@Injectable()
export class ActivityService {
  readonly added = new Subject<{ userId: string; entry: ActivityEntry }>();

  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  /** O que um PC executou. Receber o mesmo toque de novo não repete a linha. */
  async record(userId: string, entries: PcActivity[]): Promise<void> {
    const now = Date.now();
    const [, inserted] = await this.db.batch([
      this.db.delete(actionLogs).where(lt(actionLogs.at, now - RETENTION_MS)),
      this.db
        .insert(actionLogs)
        .values(
          entries.map(({ id: eventId, at, ...entry }) => ({
            ...entry,
            userId,
            eventId,
            // Relógio do PC adiantado: sem isto, a linha nunca venceria.
            at: Math.min(at, now),
          })),
        )
        .onConflictDoNothing()
        .returning({ id: actionLogs.id }),
    ]);
    const [first] = inserted;
    if (!first) return;

    const fresh = new Set(inserted.map(({ id }) => id));
    const rows = await this.select(userId, gte(actionLogs.id, first.id));
    for (const entry of rows.reverse()) {
      if (fresh.has(entry.id)) this.added.next({ userId, entry });
    }
  }

  /** Do mais novo para o mais antigo. */
  async list(
    userId: string,
    { cursor, limit }: ListOptions,
  ): Promise<ActivityPage> {
    const rows = await this.select(
      userId,
      cursor === undefined ? undefined : lt(actionLogs.id, cursor),
      limit + 1,
    );
    const items = rows.slice(0, limit);
    const nextCursor = rows.length > limit ? (items.at(-1)?.id ?? null) : null;
    return { items, nextCursor };
  }

  private async select(
    userId: string,
    condition: ReturnType<typeof lt> | undefined,
    limit = -1,
  ): Promise<ActivityEntry[]> {
    const rows = await this.db
      .select({ log: actionLogs, deviceName: devices.name })
      .from(actionLogs)
      // O PC diz qual celular tocou: o nome só aparece se o celular for da mesma conta.
      .leftJoin(
        devices,
        and(eq(devices.id, actionLogs.deviceId), eq(devices.userId, userId)),
      )
      .where(and(eq(actionLogs.userId, userId), condition))
      .orderBy(desc(actionLogs.id))
      .limit(limit);
    return rows.map(({ log, deviceName }) => {
      const { userId: _userId, eventId: _eventId, ...entry } = log;
      return { ...entry, deviceName };
    });
  }
}

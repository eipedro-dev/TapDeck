import { Inject, Injectable, Logger } from '@nestjs/common';
import type {
  ActivityEntry,
  ActivityPage,
  Button,
  ButtonPressResult,
} from '@tapdeck/shared';
import { desc, eq, lt } from 'drizzle-orm';
import { Subject } from 'rxjs';
import { type AppDatabase, DATABASE } from '../database/database';
import { actionLogs, devices } from '../database/schema';

const RETENTION_MS = 30 * 24 * 60 * 60_000;

/** Histórico dos toques, por 30 dias. Guarda o nome do botão, nunca o conteúdo da ação. */
@Injectable()
export class ActivityService {
  readonly added = new Subject<ActivityEntry>();
  private readonly logger = new Logger(ActivityService.name);

  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  /** `deviceId` nulo é um "Testar agora" da web. */
  record(
    deviceId: string | null,
    button: Button,
    { ok, errorCode, durationMs }: ButtonPressResult,
  ): void {
    try {
      const at = Date.now();
      this.db
        .delete(actionLogs)
        .where(lt(actionLogs.at, at - RETENTION_MS))
        .run();
      const { lastInsertRowid } = this.db
        .insert(actionLogs)
        .values({
          deviceId,
          buttonId: button.id,
          buttonLabel: button.label,
          actionType: button.action.type,
          ok,
          errorCode,
          durationMs,
          at,
        })
        .run();
      const [entry] = this.list({ cursor: Number(lastInsertRowid) + 1 }).items;
      if (entry) this.added.next(entry);
    } catch (error) {
      // A ação já aconteceu: falhar ao registrar não pode virar erro no celular.
      this.logger.error(error);
    }
  }

  /** Do mais novo para o mais antigo. `cursor` é o id do último item já visto. */
  list({ cursor, limit = 1 }: { cursor?: number; limit?: number }) {
    const rows = this.db
      .select({ log: actionLogs, deviceName: devices.name })
      .from(actionLogs)
      .leftJoin(devices, eq(devices.id, actionLogs.deviceId))
      .where(cursor === undefined ? undefined : lt(actionLogs.id, cursor))
      .orderBy(desc(actionLogs.id))
      .limit(limit + 1)
      .all();
    const items = rows
      .slice(0, limit)
      .map(({ log, deviceName }): ActivityEntry => ({ ...log, deviceName }));
    const nextCursor = rows.length > limit ? (items.at(-1)?.id ?? null) : null;
    return { items, nextCursor } satisfies ActivityPage;
  }
}

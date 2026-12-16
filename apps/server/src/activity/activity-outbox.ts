import { Inject, Injectable, Logger } from '@nestjs/common';
import { loggable } from '@tapdeck/server-common';
import {
  type Button,
  type ButtonPressResult,
  PC_ACTIVITY_BATCH,
  type PcActivity,
} from '@tapdeck/shared';
import { asc, lte } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { Subject } from 'rxjs';
import { type AppDatabase, DATABASE } from '../database/database';
import { activityOutbox } from '../database/schema';

/** Com a nuvem fora do ar por muito tempo, os mais antigos saem. */
const MAX_WAITING = 5_000;

/**
 * Toques esperando a nuvem. Guarda o nome do botão, nunca o conteúdo da ação. Cada um tem um id
 * próprio: se o mesmo lote chegar duas vezes, a nuvem não repete a linha.
 */
@Injectable()
export class ActivityOutbox {
  readonly added = new Subject<void>();
  private readonly logger = new Logger(ActivityOutbox.name);

  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  record(
    deviceId: string,
    button: Button,
    { ok, errorCode, durationMs }: ButtonPressResult,
  ): void {
    const entry: PcActivity = {
      id: randomUUID(),
      deviceId,
      buttonId: button.id,
      buttonLabel: button.label,
      actionType: button.action.type,
      ok,
      errorCode: errorCode ?? null,
      durationMs,
      at: Date.now(),
    };
    try {
      const { lastInsertRowid } = this.db
        .insert(activityOutbox)
        .values({ entry })
        .run();
      this.remove(Number(lastInsertRowid) - MAX_WAITING);
      this.added.next();
    } catch (error) {
      // A ação já aconteceu: falhar ao registrar não pode virar erro no celular.
      this.logger.error(loggable(error));
    }
  }

  /** Os mais antigos, até o tamanho de um envio. */
  next(): (typeof activityOutbox.$inferSelect)[] {
    return this.db
      .select()
      .from(activityOutbox)
      .orderBy(asc(activityOutbox.seq))
      .limit(PC_ACTIVITY_BATCH)
      .all();
  }

  /** Tira da fila este e os anteriores. */
  remove(upTo: number): void {
    this.db.delete(activityOutbox).where(lte(activityOutbox.seq, upTo)).run();
  }
}

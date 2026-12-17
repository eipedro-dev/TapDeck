import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, inArray, isNull } from 'drizzle-orm';
import { type AppDatabase, DATABASE } from '../database/database';
import { devices } from '../database/schema';

export type StoredDevice = typeof devices.$inferSelect;
type DeviceFields = Partial<
  Pick<StoredDevice, 'name' | 'lastSeenAt' | 'revokedAt'>
>;

/** Celulares de cada conta. Os revogados continuam na tabela, mas não aparecem daqui para fora. */
@Injectable()
export class DeviceRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  list(userId: string): Promise<StoredDevice[]> {
    return this.db
      .select()
      .from(devices)
      .where(and(eq(devices.userId, userId), isNull(devices.revokedAt)))
      .orderBy(asc(devices.createdAt));
  }

  async count(userId: string): Promise<number> {
    const [row] = await this.db
      .select({ value: count() })
      .from(devices)
      .where(and(eq(devices.userId, userId), isNull(devices.revokedAt)));
    return row?.value ?? 0;
  }

  async insert(device: typeof devices.$inferInsert): Promise<void> {
    await this.db.insert(devices).values(device);
  }

  /** Devolve os que mudaram: um id de outra conta não muda nem aparece. */
  update(
    userId: string,
    ids: string[],
    fields: DeviceFields,
  ): Promise<StoredDevice[]> {
    return this.db
      .update(devices)
      .set(fields)
      .where(
        and(
          eq(devices.userId, userId),
          inArray(devices.id, ids),
          isNull(devices.revokedAt),
        ),
      )
      .returning();
  }
}

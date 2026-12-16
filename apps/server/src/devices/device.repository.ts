import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { type AppDatabase, DATABASE } from '../database/database';
import { devices } from '../database/schema';

export type StoredDevice = typeof devices.$inferSelect;
export type NewDevice = Pick<
  StoredDevice,
  'id' | 'name' | 'tokenHash' | 'createdAt'
>;

/** Aparelhos pareados. Os revogados nunca saem daqui. */
@Injectable()
export class DeviceRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  list(): StoredDevice[] {
    return this.db
      .select()
      .from(devices)
      .where(isNull(devices.revokedAt))
      .orderBy(asc(devices.createdAt))
      .all();
  }

  find(id: string): StoredDevice | undefined {
    return this.db
      .select()
      .from(devices)
      .where(and(eq(devices.id, id), isNull(devices.revokedAt)))
      .get();
  }

  findByTokenHash(tokenHash: string): StoredDevice | undefined {
    return this.db
      .select()
      .from(devices)
      .where(and(eq(devices.tokenHash, tokenHash), isNull(devices.revokedAt)))
      .get();
  }

  /** Aparelho que já existe fica como está. */
  add(...added: NewDevice[]): void {
    if (added.length === 0) return;
    this.db.insert(devices).values(added).onConflictDoNothing().run();
  }

  update(
    id: string,
    fields: Partial<Pick<StoredDevice, 'name' | 'lastSeenAt' | 'revokedAt'>>,
  ): void {
    this.db.update(devices).set(fields).where(eq(devices.id, id)).run();
  }
}

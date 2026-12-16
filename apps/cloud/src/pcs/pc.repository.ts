import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq } from 'drizzle-orm';
import { type AppDatabase, DATABASE } from '../database/database';
import { pcs } from '../database/schema';

export type StoredPc = typeof pcs.$inferSelect;

@Injectable()
export class PcRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  list(userId: string): Promise<StoredPc[]> {
    return this.db
      .select()
      .from(pcs)
      .where(eq(pcs.userId, userId))
      .orderBy(asc(pcs.createdAt));
  }

  async count(userId: string): Promise<number> {
    const [row] = await this.db
      .select({ value: count() })
      .from(pcs)
      .where(eq(pcs.userId, userId));
    return row?.value ?? 0;
  }

  async findByTokenHash(tokenHash: string): Promise<StoredPc | undefined> {
    const [pc] = await this.db
      .select()
      .from(pcs)
      .where(eq(pcs.tokenHash, tokenHash));
    return pc;
  }

  async insert(pc: typeof pcs.$inferInsert): Promise<void> {
    await this.db.insert(pcs).values(pc);
  }

  /** Devolve o PC como ficou, ou `undefined` se ele não for desta conta. */
  async update(
    userId: string,
    id: string,
    fields: Partial<
      Pick<StoredPc, 'name' | 'host' | 'port' | 'version' | 'lastSeenAt'>
    >,
  ): Promise<StoredPc | undefined> {
    const [pc] = await this.db
      .update(pcs)
      .set(fields)
      .where(and(eq(pcs.userId, userId), eq(pcs.id, id)))
      .returning();
    return pc;
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const { rowsAffected } = await this.db
      .delete(pcs)
      .where(and(eq(pcs.userId, userId), eq(pcs.id, id)));
    return rowsAffected > 0;
  }
}

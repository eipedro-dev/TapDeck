import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import { type AppDatabase, DATABASE } from '../database/database';
import { invites, users } from '../database/schema';

export type StoredInvite = typeof invites.$inferSelect;

@Injectable()
export class InviteRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  /** Do mais novo para o mais antigo, com o nome de quem usou. */
  list() {
    return this.db
      .select({
        id: invites.id,
        createdAt: invites.createdAt,
        expiresAt: invites.expiresAt,
        usedBy: users.name,
      })
      .from(invites)
      .leftJoin(users, eq(users.id, invites.usedBy))
      .orderBy(desc(invites.createdAt));
  }

  async insert(invite: Omit<StoredInvite, 'usedBy'>): Promise<void> {
    await this.db.insert(invites).values(invite);
  }

  /** Só o convite que ainda vale: sem uso e dentro do prazo. */
  async findOpen(codeHash: string): Promise<StoredInvite | undefined> {
    const [invite] = await this.db
      .select()
      .from(invites)
      .where(
        and(
          eq(invites.codeHash, codeHash),
          isNull(invites.usedBy),
          gt(invites.expiresAt, Date.now()),
        ),
      );
    return invite;
  }

  markUsed(id: string, usedBy: string) {
    return this.db.update(invites).set({ usedBy }).where(eq(invites.id, id));
  }

  async delete(id: string): Promise<boolean> {
    const { rowsAffected } = await this.db
      .delete(invites)
      .where(and(eq(invites.id, id), isNull(invites.usedBy)));
    return rowsAffected > 0;
  }
}

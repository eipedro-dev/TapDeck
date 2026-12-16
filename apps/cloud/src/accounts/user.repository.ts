import { Inject, Injectable } from '@nestjs/common';
import { count, eq } from 'drizzle-orm';
import { type AppDatabase, DATABASE } from '../database/database';
import { users } from '../database/schema';

export type StoredUser = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

@Injectable()
export class UserRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  async count(): Promise<number> {
    const [row] = await this.db.select({ value: count() }).from(users);
    return row?.value ?? 0;
  }

  async find(id: string): Promise<StoredUser | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async findByEmail(email: string): Promise<StoredUser | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email));
    return user;
  }

  insert(user: NewUser) {
    return this.db.insert(users).values(user);
  }

  setPassword(id: string, passwordHash: string) {
    return this.db.update(users).set({ passwordHash }).where(eq(users.id, id));
  }
}

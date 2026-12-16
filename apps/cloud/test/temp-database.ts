import { type AppDatabase, openDatabase } from '../src/database/database';
import { users } from '../src/database/schema';

/** Banco de verdade que some com a conexão: nenhum arquivo para apagar. */
export const IN_MEMORY = { url: ':memory:' };

/** Banco só deste teste, com as contas `ana` e `bia`. */
export async function createTempDatabase(): Promise<AppDatabase> {
  const db = await openDatabase(IN_MEMORY);
  await db.insert(users).values(
    ['ana', 'bia'].map((id) => ({
      id,
      name: id,
      email: `${id}@example.com`,
      passwordHash: '',
      role: 'member' as const,
      createdAt: 1,
    })),
  );
  return db;
}

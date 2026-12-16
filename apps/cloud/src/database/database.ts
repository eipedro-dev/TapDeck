import { type Client, createClient } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import type { BatchItem } from 'drizzle-orm/batch';
import { join } from 'node:path';
import type { AppConfig } from '../config/config';
import * as schema from './schema';

export const DATABASE = Symbol('DATABASE');

export type AppDatabase = LibSQLDatabase<typeof schema> & { $client: Client };
/** Um comando pronto para ir em uma gravação conjunta. */
export type Statement = BatchItem<'sqlite'>;

/** Conecta (Turso ou um arquivo comum) e aplica as migrations que faltam. */
export async function openDatabase({
  url,
  authToken,
}: AppConfig['database']): Promise<AppDatabase> {
  const db = drizzle(createClient({ url, authToken }), { schema });
  await migrate(db, { migrationsFolder: join(__dirname, 'migrations') });
  return db;
}

/** Tudo ou nada, em uma ida só ao banco. */
export async function writeAll(
  db: AppDatabase,
  statements: Statement[],
): Promise<void> {
  const [first, ...others] = statements;
  if (first) await db.batch([first, ...others]);
}

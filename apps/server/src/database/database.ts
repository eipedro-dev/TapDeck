import Database from 'better-sqlite3';
import { eq } from 'drizzle-orm';
import {
  type BetterSQLite3Database,
  drizzle,
} from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import * as schema from './schema';

export const DATABASE = Symbol('DATABASE');

export type AppDatabase = BetterSQLite3Database<typeof schema> & {
  $client: Database.Database;
};
/** O banco ou uma transação aberta nele. */
export type Queryable = Pick<
  AppDatabase,
  'select' | 'insert' | 'update' | 'delete'
>;

/** Abre (ou cria) `tapdeck.db` e aplica as migrations que faltam. */
export function openDatabase(dataDir: string): AppDatabase {
  mkdirSync(dataDir, { recursive: true });
  const client = new Database(join(dataDir, 'tapdeck.db'));
  // WAL: a leitura não espera a escrita. As chaves estrangeiras vêm desligadas no SQLite.
  client.pragma('journal_mode = WAL');
  client.pragma('foreign_keys = ON');
  const db = drizzle(client, { schema });
  migrate(db, { migrationsFolder: join(__dirname, 'migrations') });
  return db;
}

export type SettingKey = 'admin_pin_hash' | 'layout_revision';

export function readSetting(db: Queryable, key: SettingKey) {
  return db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, key))
    .get()?.value;
}

export function writeSetting(
  db: Queryable,
  key: SettingKey,
  value: string,
): void {
  db.insert(schema.settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value } })
    .run();
}

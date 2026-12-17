import Database from 'better-sqlite3';
import {
  type BetterSQLite3Database,
  drizzle,
} from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import * as schema from './schema';

export const DATABASE = Symbol('DATABASE');

export type AppDatabase = BetterSQLite3Database<typeof schema> & {
  $client: Database.Database;
};

/** Abre (ou cria) `tapdeck.db` e aplica as migrations que faltam. */
export function openDatabase(dataDir: string): AppDatabase {
  mkdirSync(dataDir, { recursive: true });
  const file = join(dataDir, 'tapdeck.db');
  const client = new Database(file);
  try {
    // WAL: a leitura não espera a escrita.
    client.pragma('journal_mode = WAL');
    keepLocalDeck(client, `${file}.antes-das-contas`);
    const db = drizzle(client, { schema });
    migrate(db, { migrationsFolder: join(__dirname, 'migrations') });
    return db;
  } catch (error) {
    client.close();
    throw error;
  }
}

/**
 * Antes das contas, o deck ficava neste banco. As migrations apagam essas tabelas, então a primeira
 * abertura guarda uma cópia inteira. Se a cópia falhar, o programa para sem mexer em nada.
 */
function keepLocalDeck(client: Database.Database, copy: string): void {
  const hasLocalDeck = client
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get('pages');
  if (!hasLocalDeck || existsSync(copy)) return;
  // `VACUUM INTO` inclui o que ainda está só no arquivo do WAL; copiar o arquivo, não.
  client.prepare('VACUUM INTO ?').run(copy);
}

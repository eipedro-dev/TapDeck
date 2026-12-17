import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type AppDatabase, openDatabase } from '../src/database/database';

export interface TempDatabase {
  dataDir: string;
  db: AppDatabase;
  remove(): void;
}

export const createTempDir = () => mkdtempSync(join(tmpdir(), 'tapdeck-'));

/** Banco de verdade em uma pasta só deste teste. */
export function createTempDatabase(): TempDatabase {
  const dataDir = createTempDir();
  const db = openDatabase(dataDir);
  return {
    dataDir,
    db,
    remove: () => {
      db.$client.close();
      rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

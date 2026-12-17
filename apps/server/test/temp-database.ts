import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AppConfig } from '../src/config/config';
import { type AppDatabase, openDatabase } from '../src/database/database';
import { LinkStore } from '../src/database/link-store';
import { PC_TOKEN, STATE } from './fake-cloud';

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

export const testConfig = (change: Partial<AppConfig> = {}): AppConfig => ({
  port: 3737,
  dataDir: '',
  adapter: 'fake',
  cloudOrigin: 'http://localhost:3800',
  ...change,
});

/** Um PC já vinculado, com a cópia do deck. */
export function linkedStore(db: AppDatabase, state = STATE): LinkStore {
  const store = new LinkStore(db, testConfig());
  store.saveLink(PC_TOKEN);
  store.saveState(state);
  return store;
}

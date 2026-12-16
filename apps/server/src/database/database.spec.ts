import Database from 'better-sqlite3';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { PC_TOKEN, STATE } from '../../test/fake-cloud';
import {
  createTempDir,
  linkedStore,
  testConfig,
} from '../../test/temp-database';
import { openDatabase } from './database';
import { LinkStore } from './link-store';

let dataDir: string;
beforeEach(() => {
  dataDir = createTempDir();
});
afterEach(() => rmSync(dataDir, { recursive: true, force: true }));

const file = () => join(dataDir, 'tapdeck.db');
const copy = () => `${file()}.antes-das-contas`;
const tables = (path: string) => {
  const client = new Database(path, { readonly: true });
  const names = client
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .pluck()
    .all();
  client.close();
  return names;
};

describe('the database from before the accounts', () => {
  /** Como a versão anterior deixava: só a primeira migration aplicada, e dados ainda no WAL. */
  const createOldDatabase = () => {
    const client = new Database(file());
    client.pragma('journal_mode = WAL');
    const folder = join(__dirname, 'migrations');
    const journal = JSON.parse(
      readFileSync(join(folder, 'meta/_journal.json'), 'utf8'),
    ) as { entries: { tag: string; when: number }[] };
    const [first] = journal.entries;
    client.exec(readFileSync(join(folder, `${first!.tag}.sql`), 'utf8'));
    client.exec(
      `CREATE TABLE __drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at numeric);
       INSERT INTO __drizzle_migrations (hash, created_at) VALUES ('x', ${first!.when});
       INSERT INTO settings VALUES ('admin_pin_hash', 'hash-do-pin');
       INSERT INTO pages VALUES ('main', 'Meu deck', 3, 4, 0, 1, 1);`,
    );
    return client;
  };

  it('is copied whole before the old tables go away', () => {
    // Aberto durante a migração: prova que a cópia inclui o que está só no WAL.
    const old = createOldDatabase();
    const db = openDatabase(dataDir);

    expect(tables(file())).not.toContain('pages');
    expect(db.$client.prepare('SELECT * FROM settings').all()).toEqual([]);

    const saved = new Database(copy(), { readonly: true });
    expect(saved.prepare('SELECT name FROM pages').pluck().all()).toEqual([
      'Meu deck',
    ]);
    for (const client of [saved, db.$client, old]) client.close();
  });

  it('is copied only once', () => {
    createOldDatabase().close();
    openDatabase(dataDir).$client.close();
    const before = readFileSync(copy());

    openDatabase(dataDir).$client.close();

    expect(readFileSync(copy()).equals(before)).toBe(true);
  });

  it('is not touched when the copy fails', () => {
    createOldDatabase().close();
    const exec = jest
      .spyOn(Database.prototype, 'prepare')
      .mockImplementationOnce(() => ({ get: () => 1 }) as never)
      .mockImplementationOnce(() => {
        throw new Error('disk full');
      });

    expect(() => openDatabase(dataDir)).toThrow('disk full');
    exec.mockRestore();

    expect(tables(file())).toContain('pages');
  });
});

it('creates no copy for who starts now', () => {
  openDatabase(dataDir).$client.close();
  expect(existsSync(copy())).toBe(false);
});

describe('LinkStore', () => {
  it('remembers the link and the copy after a restart', () => {
    const db = openDatabase(dataDir);
    linkedStore(db);

    const reopened = new LinkStore(db, testConfig());

    expect(reopened.token).toBe(PC_TOKEN);
    expect(reopened.state).toEqual(STATE);
    db.$client.close();
  });

  it('treats a broken copy as missing, and keeps the link', () => {
    const db = openDatabase(dataDir);
    linkedStore(db);
    db.run(`UPDATE settings SET value = '{"pages"' WHERE key = 'state'`);

    const reopened = new LinkStore(db, testConfig());

    expect(reopened.token).toBe(PC_TOKEN);
    expect(reopened.state).toBeNull();
    db.$client.close();
  });

  it('leaves nothing of the account behind when unlinked', () => {
    const db = openDatabase(dataDir);
    const store = linkedStore(db);
    const changes = jest.fn();
    store.changed.subscribe(changes);

    store.clear();

    expect(store.token).toBeNull();
    expect(store.state).toBeNull();
    expect(changes).toHaveBeenCalledTimes(1);
    expect(db.$client.prepare('SELECT * FROM settings').all()).toEqual([]);
    db.$client.close();
  });
});

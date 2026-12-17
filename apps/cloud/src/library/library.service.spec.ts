import {
  ACCOUNT_LIMITS,
  type CreateLibraryItemInput,
  LIBRARY,
} from '@tapdeck/shared';
import { createTempDatabase } from '../../test/temp-database';
import { type AppDatabase, writeAll } from '../database/database';
import { LayoutRepository } from '../layout/layout.repository';
import { LayoutService } from '../layout/layout.service';
import { LibraryRepository } from './library.repository';
import { LibraryService } from './library.service';

const ANA = 'ana';
const BIA = 'bia';
const CUSTOM: CreateLibraryItemInput = {
  name: 'Daily',
  description: 'Reunião da manhã',
  category: 'tools',
  icon: { kind: 'builtin', key: 'video' },
  color: '#E85002',
  labelColor: 'white',
  action: { type: 'open_url', url: 'https://meet.google.com' },
};
const refusal = (code: string) => expect.objectContaining({ code }) as Error;

let db: AppDatabase;
let repository: LibraryRepository;
let library: LibraryService;
const find = async (key: string, userId = ANA) =>
  (await library.list(userId)).find((item) => item.key === key);

beforeEach(async () => {
  db = await createTempDatabase();
  repository = new LibraryRepository(db);
  library = new LibraryService(repository);
  await library.onModuleInit();
});
afterEach(() => db.$client.close());

it('offers the default library in its own order', async () => {
  expect(await library.list(ANA)).toEqual(
    LIBRARY.map((item) => ({ ...item, gradient: item.gradient ?? false })),
  );
});

it('creates, edits and deletes custom items', async () => {
  const { key } = await library.create(ANA, CUSTOM);
  expect((await library.list(ANA)).at(-1)).toEqual({
    ...CUSTOM,
    key,
    gradient: false,
    template: null,
    custom: true,
    favorite: false,
  });

  await library.update(ANA, key, {
    name: 'Diária',
    icon: { kind: 'builtin', key: 'mic' },
  });
  expect(await find(key)).toMatchObject({
    name: 'Diária',
    icon: { key: 'mic' },
    color: CUSTOM.color,
  });
  expect((await library.update(ANA, key, {})).name).toBe('Diária');

  await library.delete(ANA, key);
  expect(await find(key)).toBeUndefined();
});

it('keeps the custom items and favorites of each account apart', async () => {
  const { key } = await library.create(ANA, CUSTOM);
  await library.setFavorite(ANA, 'spotify', true);

  expect(await find(key, BIA)).toBeUndefined();
  expect((await find('spotify', BIA))?.favorite).toBe(false);
  const unknown = refusal('NOT_FOUND');
  await expect(library.update(BIA, key, { name: 'X' })).rejects.toEqual(
    unknown,
  );
  await expect(library.delete(BIA, key)).rejects.toEqual(unknown);
  await expect(library.setFavorite(BIA, key, true)).rejects.toEqual(unknown);
  expect(await find(key)).toMatchObject({ name: 'Daily' });
});

it('protects the default items, which can only be favorited', async () => {
  const forbidden = refusal('FORBIDDEN');
  await expect(library.update(ANA, 'spotify', { name: 'X' })).rejects.toEqual(
    forbidden,
  );
  await expect(library.delete(ANA, 'spotify')).rejects.toEqual(forbidden);

  await library.setFavorite(ANA, 'spotify', true);
  await library.setFavorite(ANA, 'spotify', true);
  expect((await find('spotify'))?.favorite).toBe(true);
  await library.setFavorite(ANA, 'spotify', false);
  expect((await find('spotify'))?.favorite).toBe(false);
});

it('stops at the limit of custom items of the account', async () => {
  const full = Array.from(
    { length: ACCOUNT_LIMITS.customButtons },
    (_, index) => ({
      ...CUSTOM,
      key: `k${index}`,
      template: null,
      custom: true,
      favorite: false,
    }),
  );
  await writeAll(db, library.replaceItems(ANA, full, []).statements);

  await expect(library.create(ANA, CUSTOM)).rejects.toEqual(
    refusal('CONFLICT'),
  );
  expect((await library.create(BIA, CUSTOM)).name).toBe('Daily');
});

it('updates the default items on start, keeping what is from the user', async () => {
  const { key } = await library.create(ANA, CUSTOM);
  await library.setFavorite(ANA, 'spotify', true);

  // Como ficaria depois de uma versão nova, com um item renomeado e os outros removidos.
  const [spotify] = LIBRARY.filter((item) => item.key === 'spotify');
  await repository.syncDefaults([{ ...spotify!, name: 'Spotify novo' }]);

  expect(await library.list(ANA)).toMatchObject([
    { key: 'spotify', name: 'Spotify novo', favorite: true },
    { key, name: 'Daily' },
  ]);
});

it('keeps the deck buttons whose default item left the library', async () => {
  const layout = new LayoutService(new LayoutRepository(db));
  await writeAll(db, layout.defaultDeck(ANA));
  const onDeck = async (label: string) =>
    (await layout.getLayout(ANA)).pages
      .flatMap((page) => page.buttons)
      .find((button) => button.label === label);
  const { libraryKey, ...discord } = (await onDeck('Discord'))!;
  expect(libraryKey).toBe('discord');

  await repository.syncDefaults(
    LIBRARY.filter((item) => item.key === 'spotify'),
  );

  // Sem a ligação: a web não o confunde com um botão personalizado.
  expect(await onDeck('Discord')).toEqual(discord);
  expect((await onDeck('Spotify'))?.libraryKey).toBe('spotify');
});

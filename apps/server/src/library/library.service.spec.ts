import { type CreateLibraryItemInput, LIBRARY } from '@tapdeck/shared';
import {
  createTempDatabase,
  type TempDatabase,
} from '../../test/temp-database';
import { LayoutRepository } from '../layout/layout.repository';
import { LayoutService } from '../layout/layout.service';
import { LibraryRepository } from './library.repository';
import { LibraryService } from './library.service';

const CUSTOM: CreateLibraryItemInput = {
  name: 'Daily',
  description: 'Reunião da manhã',
  category: 'tools',
  icon: { kind: 'builtin', key: 'video' },
  color: '#E85002',
  labelColor: 'white',
  action: { type: 'open_url', url: 'https://meet.google.com' },
};

let temp: TempDatabase;
let library: LibraryService;
const find = (key: string) => library.list().find((item) => item.key === key);

beforeEach(() => {
  temp = createTempDatabase();
  library = new LibraryService(new LibraryRepository(temp.db));
});
afterEach(() => temp.remove());

it('offers the default library in its own order', () => {
  expect(library.list()).toEqual(
    LIBRARY.map((item) => ({ ...item, gradient: item.gradient ?? false })),
  );
});

it('creates, edits and deletes custom items', () => {
  const { key } = library.create(CUSTOM);
  expect(library.list().at(-1)).toEqual({
    ...CUSTOM,
    key,
    gradient: false,
    template: null,
    custom: true,
    favorite: false,
  });

  library.update(key, {
    name: 'Diária',
    icon: { kind: 'builtin', key: 'mic' },
  });
  expect(find(key)).toMatchObject({
    name: 'Diária',
    icon: { key: 'mic' },
    color: CUSTOM.color,
  });
  expect(library.update(key, {}).name).toBe('Diária');

  library.delete(key);
  expect(find(key)).toBeUndefined();
});

it('protects the default items, which can only be favorited', () => {
  const forbidden = expect.objectContaining({ code: 'FORBIDDEN' }) as Error;

  expect(() => library.update('spotify', { name: 'X' })).toThrow(forbidden);
  expect(() => library.delete('spotify')).toThrow(forbidden);

  library.setFavorite('spotify', true);
  expect(find('spotify')?.favorite).toBe(true);
  expect(() => library.setFavorite('x', true)).toThrow(
    expect.objectContaining({ code: 'NOT_FOUND' }) as Error,
  );
});

it('updates the default items on start, keeping what is from the user', () => {
  const repository = new LibraryRepository(temp.db);
  const { key } = library.create(CUSTOM);
  library.setFavorite('spotify', true);

  // Como ficaria depois de uma versão nova, com um item renomeado e os outros removidos.
  const [spotify] = LIBRARY.filter((item) => item.key === 'spotify');
  repository.syncDefaults([{ ...spotify!, name: 'Spotify novo' }]);

  expect(library.list()).toMatchObject([
    { key: 'spotify', name: 'Spotify novo', favorite: true },
    { key, name: 'Daily' },
  ]);
});

it('keeps the deck buttons whose default item left the library', () => {
  const layout = new LayoutService(new LayoutRepository(temp.db));
  const spotify = LIBRARY.filter((item) => item.key === 'spotify');
  const onDeck = (label: string) =>
    layout
      .getLayout()
      .pages.flatMap((page) => page.buttons)
      .find((button) => button.label === label);
  const { libraryKey, ...discord } = onDeck('Discord')!;
  expect(libraryKey).toBe('discord');

  new LibraryRepository(temp.db).syncDefaults(spotify);

  // Sem a ligação: a web não o confunde com um botão personalizado.
  expect(onDeck('Discord')).toEqual(discord);
  expect(onDeck('Spotify')?.libraryKey).toBe('spotify');
});

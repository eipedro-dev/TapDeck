import {
  BACKUP_VERSION,
  type CreateLibraryItemInput,
  DeckBackup,
  DEFAULT_LAYOUT,
  type LibraryItem,
} from '@tapdeck/shared';
import { createTempDatabase } from '../../test/temp-database';
import { type AppDatabase, writeAll } from '../database/database';
import { LibraryRepository } from '../library/library.repository';
import { LibraryService } from '../library/library.service';
import { DeckImportService } from './deck-import.service';
import { LayoutRepository } from './layout.repository';
import { LayoutService } from './layout.service';

const INPUT: CreateLibraryItemInput = {
  name: 'Daily',
  description: 'Reunião da manhã',
  category: 'tools',
  icon: { kind: 'builtin', key: 'video' },
  color: '#E85002',
  labelColor: 'white',
  action: { type: 'open_url', url: 'https://meet.google.com' },
};
const DAILY: LibraryItem = {
  ...INPUT,
  key: 'custom-1',
  template: null,
  custom: true,
  favorite: true,
};
const [main] = DEFAULT_LAYOUT.pages;
const [first, second, third] = main!.buttons;
/** O mesmo formato que a central antiga exporta. */
const BACKUP = DeckBackup.parse({
  version: BACKUP_VERSION,
  pages: [
    {
      ...main,
      name: 'Meu deck',
      buttons: [
        { ...first, label: 'Daily', libraryKey: 'custom-1' },
        { ...second, libraryKey: 'spotify' },
        { ...third, libraryKey: 'gone-long-ago' },
      ],
    },
  ],
  customButtons: [DAILY],
  favorites: ['custom-1', 'spotify', 'gone-long-ago'],
});

let db: AppDatabase;
let layout: LayoutService;
let library: LibraryService;
let importer: DeckImportService;

beforeEach(async () => {
  db = await createTempDatabase();
  layout = new LayoutService(new LayoutRepository(db));
  library = new LibraryService(new LibraryRepository(db));
  await library.onModuleInit();
  await writeAll(db, layout.defaultDeck('ana'));
  importer = new DeckImportService(layout, library);
});
afterEach(() => db.$client.close());

const customOf = async (userId: string) =>
  (await library.list(userId)).filter(({ custom }) => custom);

it('replaces the deck, the custom buttons and the favorites', async () => {
  await library.create('ana', INPUT);

  const { pages } = await importer.import('ana', BACKUP);

  expect(pages.map(({ name }) => name)).toEqual(['Meu deck']);
  const [daily, ...others] = await customOf('ana');
  expect(others).toEqual([]);
  expect(daily).toMatchObject({ name: 'Daily', favorite: true });
  // O botão do deck continua ligado ao personalizado, agora com a chave nova.
  expect(pages[0]?.buttons.map(({ libraryKey }) => libraryKey)).toEqual([
    daily?.key,
    'spotify',
    undefined,
  ]);
  const favorites = (await library.list('ana')).filter((i) => i.favorite);
  expect(favorites.map(({ key }) => key)).toEqual(['spotify', daily?.key]);
});

it('lets two accounts bring the same file', async () => {
  await importer.import('ana', BACKUP);
  await importer.import('bia', BACKUP);
  await importer.import('bia', BACKUP);

  const [[anas], [bias]] = [await customOf('ana'), await customOf('bia')];
  expect(anas?.key).not.toBe(bias?.key);
  expect((await layout.getLayout('ana')).pages).toHaveLength(1);
  expect((await layout.getLayout('bia')).pages).toHaveLength(1);
});

it('keeps everything as it was when the file cannot be saved', async () => {
  const before = await layout.getLayout('ana');
  const { key } = await library.create('ana', INPUT);
  const [page] = BACKUP.pages;
  const repeated = {
    ...page!,
    buttons: [page!.buttons[0]!, page!.buttons[0]!],
  };

  // O contrato barra dois botões na mesma célula; aqui, a prova de que o banco também barra.
  await expect(
    importer.import('ana', { ...BACKUP, pages: [repeated] }),
  ).rejects.toThrow();

  expect(await layout.getLayout('ana')).toEqual(before);
  expect((await customOf('ana')).map((item) => item.key)).toEqual([key]);
});

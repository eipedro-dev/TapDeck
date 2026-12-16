import {
  ACCOUNT_LIMITS,
  type CreateButtonInput,
  DEFAULT_LAYOUT,
  type ErrorCode,
  LayoutSchema,
} from '@tapdeck/shared';
import { createTempDatabase } from '../../test/temp-database';
import { type AppDatabase, writeAll } from '../database/database';
import { LibraryRepository } from '../library/library.repository';
import { LibraryService } from '../library/library.service';
import { LayoutRepository } from './layout.repository';
import { type LayoutChange, LayoutService } from './layout.service';

const ANA = 'ana';
const BIA = 'bia';

let db: AppDatabase;
let layout: LayoutService;
let changes: LayoutChange[];
let mainId: string;
let mediaId: string;

beforeEach(async () => {
  db = await createTempDatabase();
  await new LibraryService(new LibraryRepository(db)).onModuleInit();
  layout = new LayoutService(new LayoutRepository(db));
  await writeAll(db, [...layout.defaultDeck(ANA), ...layout.defaultDeck(BIA)]);
  [mainId = '', mediaId = ''] = (await pagesOf(ANA)).map(({ id }) => id);
  changes = [];
  layout.changed.subscribe((change) => changes.push(change));
});
afterEach(() => db.$client.close());

const pagesOf = async (userId: string) =>
  (await layout.getLayout(userId)).pages;
const page = async (id: string) =>
  (await pagesOf(ANA)).find((entry) => entry.id === id);
const buttonsOf = async (id: string) => (await page(id))?.buttons ?? [];
const buttonAt = async (pageId: string, row: number, col: number) =>
  (await buttonsOf(pageId)).find(
    (entry) => entry.row === row && entry.col === col,
  )!;
const button = (row: number, col: number): CreateButtonInput => ({
  row,
  col,
  label: 'Daily',
  icon: { kind: 'builtin', key: 'video' },
  color: '#E85002',
  labelColor: 'black',
  action: { type: 'open_url', url: 'https://meet.google.com' },
});
const emptyPage = async () => (await layout.createPage(ANA, NEW_PAGE)).id;
const NEW_PAGE = { name: 'Nova' } as Parameters<LayoutService['createPage']>[1];

const expectRefusal = async (code: ErrorCode, run: () => Promise<unknown>) => {
  const before = await layout.getLayout(ANA);
  await expect(run()).rejects.toEqual(expect.objectContaining({ code }));
  expect(await layout.getLayout(ANA)).toEqual(before);
};

it('starts each account with its own copy of the default deck', async () => {
  const { revision, pages } = LayoutSchema.parse(await layout.getLayout(ANA));
  const others = await pagesOf(BIA);

  expect(revision).toBe(DEFAULT_LAYOUT.revision);
  expect(pages.map(({ name }) => name)).toEqual(['Principal', 'Mídia']);
  expect(pages[0]?.buttons).toHaveLength(12);
  const ids = [...pages, ...others].flatMap(({ id, buttons }) => [
    id,
    ...buttons.map((entry) => entry.id),
  ]);
  expect(new Set(ids).size).toBe(ids.length);
});

it('never reaches the deck of another account', async () => {
  const before = await layout.getLayout(BIA);
  const [theirs] = before.pages;
  const theirButton = theirs!.buttons[0]!.id;
  const cell = { pageId: theirs!.id, row: 0, col: 0 };
  const mine = await buttonAt(mainId, 0, 0);

  await expectRefusal('NOT_FOUND', () => layout.deletePage(ANA, theirs!.id));
  await expectRefusal('NOT_FOUND', () => layout.deleteButton(ANA, theirButton));
  await expectRefusal('NOT_FOUND', () => layout.moveButton(ANA, mine.id, cell));
  await expectRefusal('NOT_FOUND', () =>
    layout.createPage(ANA, { ...NEW_PAGE, copyFrom: theirs!.id }),
  );
  await layout.deletePage(ANA, mediaId);

  expect(await layout.getLayout(BIA)).toEqual(before);
});

describe('pages', () => {
  it('adds an empty 4×3 page at the end', async () => {
    const created = await layout.createPage(ANA, NEW_PAGE);

    expect(created).toMatchObject({ rows: 3, cols: 4, buttons: [] });
    expect((await pagesOf(ANA)).at(-1)?.id).toBe(created.id);
  });

  it('copies a page with its buttons, without sharing them', async () => {
    const copy = await layout.createPage(ANA, {
      ...NEW_PAGE,
      copyFrom: mainId,
    });

    expect(copy.buttons).toHaveLength(12);
    await layout.deletePage(ANA, copy.id);
    expect(await buttonsOf(mainId)).toHaveLength(12);
  });

  it('renames, reorders and deletes', async () => {
    await layout.updatePage(ANA, mediaId, { name: 'Som' });
    await layout.reorderPages(ANA, [mediaId, mainId]);
    expect((await pagesOf(ANA)).map(({ name }) => name)).toEqual([
      'Som',
      'Principal',
    ]);

    await layout.deletePage(ANA, mainId);
    expect(await pagesOf(ANA)).toHaveLength(1);
  });

  it('keeps at least one page', async () => {
    await layout.deletePage(ANA, mediaId);
    await expectRefusal('CONFLICT', () => layout.deletePage(ANA, mainId));
  });

  it('stops at the limit of pages of the account', async () => {
    const pages = await pagesOf(ANA);
    const many = Array.from({ length: ACCOUNT_LIMITS.pages }, () => pages[0]!);
    await layout.replaceDeck(ANA, many, []);

    await expectRefusal('CONFLICT', () => layout.createPage(ANA, NEW_PAGE));
  });

  it('refuses a grid that would hide buttons', async () => {
    await expectRefusal('CONFLICT', () =>
      layout.updatePage(ANA, mainId, { cols: 3 }),
    );
    expect((await layout.updatePage(ANA, mainId, { rows: 4 })).rows).toBe(4);
  });

  it('refuses an order that does not have every page once', async () => {
    const orders = [[mainId], [mainId, mainId], [mainId, 'other']];
    for (const ids of orders) {
      await expectRefusal('VALIDATION_ERROR', () =>
        layout.reorderPages(ANA, ids),
      );
    }
  });
});

describe('buttons', () => {
  it('saves every field of a new button', async () => {
    const pageId = await emptyPage();
    const created = await layout.createButton(ANA, pageId, button(1, 2));

    expect(await buttonsOf(pageId)).toEqual([
      { ...button(1, 2), id: created.id, pageId, gradient: false },
    ]);
  });

  it('changes only the fields sent', async () => {
    const before = await buttonAt(mainId, 0, 0);
    const change = {
      icon: { kind: 'builtin' as const, key: 'rocket' },
      gradient: true,
    };

    await layout.updateButton(ANA, before.id, change);

    expect(await buttonAt(mainId, 0, 0)).toEqual({ ...before, ...change });
  });

  it('moves to an empty cell, even on another page', async () => {
    const { id } = await buttonAt(mainId, 0, 0);
    const pageId = await emptyPage();

    await layout.moveButton(ANA, id, { pageId, row: 2, col: 3 });

    expect((await buttonAt(pageId, 2, 3)).id).toBe(id);
    expect(await buttonsOf(mainId)).toHaveLength(11);
  });

  it('swaps with the button already there', async () => {
    const first = await buttonAt(mainId, 0, 0);
    const last = await buttonAt(mediaId, 2, 3);

    await layout.moveButton(ANA, first.id, { pageId: mediaId, row: 2, col: 3 });

    expect((await buttonAt(mediaId, 2, 3)).id).toBe(first.id);
    expect((await buttonAt(mainId, 0, 0)).id).toBe(last.id);
  });

  it('ignores a move to the same cell', async () => {
    const { id } = await buttonAt(mainId, 0, 0);
    await layout.moveButton(ANA, id, { pageId: mainId, row: 0, col: 0 });

    expect(changes).toEqual([]);
  });

  it('refuses an occupied cell, a cell outside the grid and unknown ids', async () => {
    const { id } = await buttonAt(mainId, 0, 0);

    await expectRefusal('CONFLICT', () =>
      layout.createButton(ANA, mainId, button(0, 0)),
    );
    await expectRefusal('VALIDATION_ERROR', () =>
      layout.moveButton(ANA, id, { pageId: mainId, row: 3, col: 0 }),
    );
    await expectRefusal('NOT_FOUND', () =>
      layout.updateButton(ANA, 'x', { label: 'X' }),
    );
    await expectRefusal('NOT_FOUND', () =>
      layout.updatePage(ANA, 'x', { name: 'X' }),
    );
  });

  it('keeps one button per cell when two arrive together', async () => {
    const pageId = await emptyPage();
    const results = await Promise.allSettled([
      layout.createButton(ANA, pageId, button(0, 0)),
      layout.createButton(ANA, pageId, button(0, 0)),
    ]);

    expect(results.map(({ status }) => status)).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(await buttonsOf(pageId)).toHaveLength(1);
  });
});

it('raises the revision by one and announces each change', async () => {
  const id = await emptyPage();
  const created = await layout.createButton(ANA, id, button(0, 0));
  await layout.updateButton(ANA, created.id, { label: 'X' });
  await layout.deleteButton(ANA, created.id);
  await layout.deletePage(ANA, id);

  expect(changes).toEqual(
    [2, 3, 4, 5, 6].map((revision) => ({ userId: ANA, revision })),
  );
  expect((await layout.getLayout(ANA)).revision).toBe(6);
});

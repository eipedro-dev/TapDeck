import {
  type CreateButtonInput,
  DEFAULT_LAYOUT,
  type ErrorCode,
  LayoutSchema,
} from '@tapdeck/shared';
import {
  createTempDatabase,
  type TempDatabase,
} from '../../test/temp-database';
import { LayoutRepository } from './layout.repository';
import { LayoutService } from './layout.service';

let temp: TempDatabase;
let layout: LayoutService;
let revisions: number[];

const openLayout = () => new LayoutService(new LayoutRepository(temp.db));

beforeEach(() => {
  temp = createTempDatabase();
  layout = openLayout();
  revisions = [];
  layout.changed.subscribe((revision) => revisions.push(revision));
});
afterEach(() => temp.remove());

const button = (row: number, col: number): CreateButtonInput => ({
  row,
  col,
  label: 'Daily',
  icon: { kind: 'builtin', key: 'video' },
  color: '#E85002',
  labelColor: 'black',
  action: { type: 'open_url', url: 'https://meet.google.com' },
});
const emptyPage = () => layout.createPage({ name: 'Nova' }).id;
const page = (id: string) =>
  layout.getLayout().pages.find((entry) => entry.id === id);
const cellOf = (id: string) => {
  const found = layout.findButton(id);
  return found && [found.pageId, found.row, found.col];
};
const expectRefusal = (code: ErrorCode, run: () => unknown) => {
  const before = layout.getLayout();
  expect(run).toThrow(expect.objectContaining({ code }));
  expect(layout.getLayout()).toEqual(before);
};

describe('first use', () => {
  it('starts with the default deck', () => {
    const { revision, pages } = LayoutSchema.parse(layout.getLayout());

    expect(revision).toBe(DEFAULT_LAYOUT.revision);
    expect(pages.map(({ name }) => name)).toEqual(['Principal', 'Mídia']);
    expect(pages[0]?.buttons).toHaveLength(12);
  });

  it('does not bring the default deck back after a restart', () => {
    layout.deletePage('media');
    layout.deleteButton('main-1');

    const { pages } = openLayout().getLayout();

    expect(pages).toHaveLength(1);
    expect(pages[0]?.buttons).toHaveLength(11);
  });
});

describe('pages', () => {
  it('adds an empty 4×3 page at the end', () => {
    const created = layout.createPage({ name: 'Jogos' });

    expect(created).toMatchObject({ rows: 3, cols: 4, buttons: [] });
    expect(layout.getLayout().pages.at(-1)?.id).toBe(created.id);
  });

  it('copies a page with its buttons, without sharing them', () => {
    const copy = layout.createPage({ name: 'Cópia', copyFrom: 'main' });

    expect(copy.buttons).toHaveLength(12);
    layout.deletePage(copy.id);
    expect(page('main')?.buttons).toHaveLength(12);
  });

  it('renames, reorders and deletes', () => {
    layout.updatePage('media', { name: 'Som' });
    layout.reorderPages(['media', 'main']);
    expect(layout.getLayout().pages.map(({ name }) => name)).toEqual([
      'Som',
      'Principal',
    ]);

    layout.deletePage('main');
    expect(layout.findButton('main-1')).toBeUndefined();
  });

  it('keeps at least one page', () => {
    layout.deletePage('media');
    expectRefusal('CONFLICT', () => layout.deletePage('main'));
  });

  it('refuses a grid that would hide buttons', () => {
    expectRefusal('CONFLICT', () => layout.updatePage('main', { cols: 3 }));
    expect(layout.updatePage('main', { rows: 4 }).rows).toBe(4);
  });

  it.each([
    ['missing', ['main']],
    ['repeated', ['main', 'main']],
    ['unknown', ['main', 'other']],
  ])('refuses an order with a %s page', (_, ids) => {
    expectRefusal('VALIDATION_ERROR', () => layout.reorderPages(ids));
  });
});

describe('buttons', () => {
  it('saves every field of a new button', () => {
    const created = layout.createButton(emptyPage(), button(1, 2));

    expect(layout.findButton(created.id)).toEqual({
      ...button(1, 2),
      id: created.id,
      pageId: created.pageId,
      gradient: false,
    });
  });

  it('changes only the fields sent', () => {
    const before = layout.findButton('main-1');

    layout.updateButton('main-1', {
      icon: { kind: 'builtin', key: 'rocket' },
      gradient: true,
    });

    expect(layout.findButton('main-1')).toEqual({
      ...before,
      icon: { kind: 'builtin', key: 'rocket' },
      gradient: true,
    });
  });

  it('moves to an empty cell, even on another page', () => {
    const target = emptyPage();

    layout.moveButton('main-1', { pageId: target, row: 2, col: 3 });

    expect(cellOf('main-1')).toEqual([target, 2, 3]);
    expect(page('main')?.buttons).toHaveLength(11);
  });

  it('swaps with the button already there', () => {
    layout.moveButton('main-1', { pageId: 'media', row: 2, col: 3 });

    expect(cellOf('main-1')).toEqual(['media', 2, 3]);
    expect(cellOf('media-12')).toEqual(['main', 0, 0]);
  });

  it('ignores a move to the same cell', () => {
    layout.moveButton('main-1', { pageId: 'main', row: 0, col: 0 });

    expect(revisions).toEqual([]);
  });

  it('refuses an occupied cell, a cell outside the grid and unknown ids', () => {
    expectRefusal('CONFLICT', () => layout.createButton('main', button(0, 0)));
    expectRefusal('VALIDATION_ERROR', () =>
      layout.moveButton('main-1', { pageId: 'main', row: 3, col: 0 }),
    );
    expectRefusal('NOT_FOUND', () => layout.createButton('x', button(0, 0)));
    expectRefusal('NOT_FOUND', () => layout.updateButton('x', { label: 'X' }));
    expectRefusal('NOT_FOUND', () => layout.deleteButton('x'));
    expectRefusal('NOT_FOUND', () => layout.updatePage('x', { name: 'X' }));
  });
});

it('raises the revision by one and announces each change', () => {
  const id = emptyPage();
  const created = layout.createButton(id, button(0, 0));
  layout.updateButton(created.id, { label: 'X' });
  layout.deleteButton(created.id);
  layout.deletePage(id);

  expect(revisions).toEqual([2, 3, 4, 5, 6]);
  expect(layout.getLayout().revision).toBe(6);
});

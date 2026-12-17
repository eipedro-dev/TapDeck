import { describe, expect, it } from 'vitest';
import { GRID_LIMITS, LayoutSchema, PageSchema } from '../src';

const button = (over: Record<string, unknown> = {}) => ({
  id: 'b1',
  pageId: 'p1',
  row: 0,
  col: 0,
  label: 'Mudo',
  icon: { kind: 'builtin', key: 'volume-mute' },
  color: '#333333',
  action: { type: 'media', command: 'mute' },
  ...over,
});

const page = (over: Record<string, unknown> = {}) => ({
  id: 'p1',
  name: 'Principal',
  rows: GRID_LIMITS.defaultRows,
  cols: GRID_LIMITS.defaultCols,
  position: 0,
  buttons: [button()],
  ...over,
});

describe('PageSchema', () => {
  it('accepts a valid page', () => {
    expect(PageSchema.safeParse(page()).success).toBe(true);
  });

  it('enforces the grid limits (min 2 cols × 3 rows)', () => {
    expect(PageSchema.safeParse(page({ cols: 1, buttons: [] })).success).toBe(false);
    expect(PageSchema.safeParse(page({ rows: 2, buttons: [] })).success).toBe(false);
    expect(PageSchema.safeParse(page({ cols: 2, rows: 3, buttons: [] })).success).toBe(true);
    expect(PageSchema.safeParse(page({ cols: 9, buttons: [] })).success).toBe(false);
  });

  it('rejects buttons outside the grid', () => {
    expect(PageSchema.safeParse(page({ buttons: [button({ row: 3 })] })).success).toBe(false);
    expect(PageSchema.safeParse(page({ buttons: [button({ col: 4 })] })).success).toBe(false);
  });

  it('rejects two buttons in the same cell', () => {
    const result = PageSchema.safeParse(page({ buttons: [button(), button({ id: 'b2' })] }));
    expect(result.success).toBe(false);
  });

  it('accepts an optional gradient flag', () => {
    expect(PageSchema.safeParse(page({ buttons: [button({ gradient: true })] })).success).toBe(
      true,
    );
    expect(PageSchema.safeParse(page({ buttons: [button({ gradient: 'yes' })] })).success).toBe(
      false,
    );
  });

  it('accepts only black or white as label color', () => {
    const withLabel = (labelColor: string) =>
      PageSchema.safeParse(page({ buttons: [button({ labelColor })] })).success;
    expect(withLabel('black')).toBe(true);
    expect(withLabel('white')).toBe(true);
    expect(withLabel('#FFFFFF')).toBe(false);
  });

  it('validates colors and labels', () => {
    expect(PageSchema.safeParse(page({ buttons: [button({ color: 'red' })] })).success).toBe(false);
    expect(PageSchema.safeParse(page({ buttons: [button({ label: '  ' })] })).success).toBe(false);
    expect(
      PageSchema.safeParse(page({ buttons: [button({ label: 'x'.repeat(25) })] })).success,
    ).toBe(false);
  });
});

describe('LayoutSchema', () => {
  it('requires a non-negative integer revision', () => {
    expect(LayoutSchema.safeParse({ revision: 0, pages: [page()] }).success).toBe(true);
    expect(LayoutSchema.safeParse({ revision: -1, pages: [] }).success).toBe(false);
    expect(LayoutSchema.safeParse({ revision: 1.5, pages: [] }).success).toBe(false);
  });
});

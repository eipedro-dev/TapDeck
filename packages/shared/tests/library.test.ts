import { describe, expect, it } from 'vitest';
import {
  BRAND_ICON_KEYS,
  CreateLibraryItemInput,
  isBrandIconKey,
  isDefaultLibraryKey,
  isIconKey,
  LIBRARY,
  LibraryItemSchema,
  LOGO_BUTTON_COLOR,
} from '../src';

describe('LIBRARY', () => {
  it('has 68 items with unique keys, none of them custom', () => {
    expect(LIBRARY).toHaveLength(68);
    expect(new Set(LIBRARY.map((i) => i.key)).size).toBe(68);
    expect(LIBRARY.some((i) => i.custom || i.favorite)).toBe(false);
  });

  it('fits every item in the schema stored by the server', () => {
    for (const item of LIBRARY)
      expect(LibraryItemSchema.safeParse(item).error, item.key).toBe(undefined);
  });

  it('has an action for every item, except the templates', () => {
    for (const item of LIBRARY) expect(item.action === null, item.key).toBe(item.template !== null);
  });

  it('never simulates Win+L, which Windows ignores', () => {
    expect(LIBRARY.find((i) => i.key === 'lock')?.action).toEqual({
      type: 'system',
      command: 'lock',
    });
  });

  it('has exactly two templates: app and url', () => {
    expect(LIBRARY.filter((i) => i.template !== null).map((i) => i.template)).toEqual([
      'app',
      'url',
    ]);
  });

  it('only uses icons from the icon registry', () => {
    for (const { key, icon } of LIBRARY)
      expect(icon.kind === 'builtin' && isIconKey(icon.key), key).toBe(true);
  });

  it('offers every logo, always on the dark background', () => {
    const logos = LIBRARY.filter((i) => i.icon.kind === 'builtin' && isBrandIconKey(i.icon.key));
    expect(BRAND_ICON_KEYS.filter((brand) => !isDefaultLibraryKey(brand))).toEqual([]);
    for (const item of logos) {
      expect(item.color, item.key).toBe(LOGO_BUTTON_COLOR);
      expect(item.gradient, item.key).toBeFalsy();
    }
  });

  it('gives each OBS and Discord command its own shortcut, shown in the description', () => {
    const linked = LIBRARY.filter((i) => /^(obs|discord)_/.test(i.key));
    expect(linked).toHaveLength(13);
    const shortcuts = linked.map(({ key, description, action }) => {
      const shortcut = action?.type === 'hotkey' ? action.keys.join('+') : '';
      expect(shortcut, key).toMatch(/F(1[3-9]|2[0-4])$/);
      expect(description, key).toContain(shortcut);
      return shortcut;
    });
    expect(new Set(shortcuts).size).toBe(13);
  });

  it('tells default items from custom ones', () => {
    expect(isDefaultLibraryKey('spotify')).toBe(true);
    expect(isDefaultLibraryKey('0d1c9f7e')).toBe(false);
    expect(isDefaultLibraryKey(undefined)).toBe(false);
  });
});

describe('CreateLibraryItemInput', () => {
  const input = {
    name: 'Daily',
    description: '',
    category: 'tools',
    icon: { kind: 'builtin', key: 'video' },
    color: '#E85002',
    action: { type: 'open_url', url: 'https://meet.google.com' },
  };

  it('accepts a custom button', () => {
    expect(CreateLibraryItemInput.safeParse(input).success).toBe(true);
  });

  it('ignores fields only the server can set', () => {
    const parsed = CreateLibraryItemInput.parse({ ...input, key: 'spotify', custom: false });
    expect(parsed).not.toHaveProperty('key');
    expect(parsed).not.toHaveProperty('custom');
  });

  it('requires an action', () => {
    expect(CreateLibraryItemInput.safeParse({ ...input, action: null }).success).toBe(false);
  });
});

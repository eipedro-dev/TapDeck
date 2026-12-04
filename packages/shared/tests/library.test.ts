import { describe, expect, it } from 'vitest';
import { ActionSchema, LIBRARY, assertLibraryIsValid, isIconKey } from '../src';

describe('LIBRARY', () => {
  it('has exactly 24 items with unique keys', () => {
    expect(LIBRARY).toHaveLength(24);
    expect(new Set(LIBRARY.map((i) => i.key)).size).toBe(24);
  });

  it('has valid actions for every non-template item', () => {
    for (const item of LIBRARY) {
      if (item.template === null) {
        expect(item.action, item.key).not.toBeNull();
        expect(ActionSchema.safeParse(item.action).success, item.key).toBe(true);
      } else {
        expect(item.action, item.key).toBeNull();
      }
    }
    expect(() => assertLibraryIsValid()).not.toThrow();
  });

  it('has exactly two templates: app and url', () => {
    expect(LIBRARY.filter((i) => i.template !== null).map((i) => i.template)).toEqual([
      'app',
      'url',
    ]);
  });

  it('only uses icons from the icon registry', () => {
    for (const item of LIBRARY) {
      expect(isIconKey(item.icon), `${item.key} -> ${item.icon}`).toBe(true);
    }
  });

  it('uses valid hex colors', () => {
    for (const item of LIBRARY) expect(item.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });
});

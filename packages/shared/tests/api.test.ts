import { describe, expect, it } from 'vitest';
import {
  ActivityQuery,
  CreatePageInput,
  DEFAULT_LAYOUT,
  isBrandIconKey,
  isIconKey,
  LayoutSchema,
  LIBRARY,
  LOGO_BUTTON_COLOR,
  PairingClaimInput,
  PairingClaimResult,
} from '../src';

describe('pairing claim', () => {
  const input = { code: 'a'.repeat(22), deviceName: ' Galaxy A10 ' };

  it('accepts a valid claim and trims the device name', () => {
    expect(PairingClaimInput.parse(input).deviceName).toBe('Galaxy A10');
  });

  it.each([
    ['a short code', { ...input, code: '123456' }],
    ['an empty name', { ...input, deviceName: '  ' }],
    ['a long name', { ...input, deviceName: 'x'.repeat(65) }],
  ])('rejects %s', (_, value) => {
    expect(PairingClaimInput.safeParse(value).success).toBe(false);
  });

  it('requires a token long enough for the handshake', () => {
    const result = { deviceId: 'd1', token: 'short', serverName: 'PC' };
    expect(PairingClaimResult.safeParse(result).success).toBe(false);
    expect(PairingClaimResult.safeParse({ ...result, token: 't'.repeat(43) }).success).toBe(true);
  });
});

describe('DEFAULT_LAYOUT', () => {
  const buttons = DEFAULT_LAYOUT.pages.flatMap((page) => page.buttons);

  it('is valid, with 24 uniquely identified buttons', () => {
    expect(LayoutSchema.safeParse(DEFAULT_LAYOUT).success).toBe(true);
    expect(new Set(buttons.map((button) => button.id)).size).toBe(24);
  });

  it('only uses registered icons', () => {
    for (const { icon } of buttons)
      expect(icon.kind === 'builtin' && isIconKey(icon.key)).toBe(true);
  });

  it('shows the logos on the dark background, without gradient', () => {
    const logos = buttons.filter(({ icon }) => icon.kind === 'builtin' && isBrandIconKey(icon.key));
    expect(logos.map((button) => button.label)).toEqual([
      'Chrome',
      'Discord',
      'Spotify',
      'Steam',
      'VS Code',
      'Figma',
      'Docker',
    ]);
    for (const { color, gradient } of logos) {
      expect(color).toBe(LOGO_BUTTON_COLOR);
      expect(gradient).toBeFalsy();
    }
  });

  it('keeps the action of the library item each button came from', () => {
    for (const { libraryKey, action } of buttons) {
      if (!libraryKey) continue;
      expect(action).toEqual(LIBRARY.find((item) => item.key === libraryKey)?.action);
    }
  });
});

describe('web inputs', () => {
  it('creates pages with the 4×3 grid by default', () => {
    expect(CreatePageInput.parse({ name: 'Jogos' })).toEqual({ name: 'Jogos', cols: 4, rows: 3 });
  });

  it('reads the activity query from the URL', () => {
    expect(ActivityQuery.parse({ cursor: '12' })).toEqual({ cursor: 12, limit: 20 });
    expect(ActivityQuery.safeParse({ limit: '1000' }).success).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { LIBRARY, toggleOf, type Action } from '../src';

const hotkey: Action = { type: 'hotkey', keys: ['F22'] };

describe('toggleOf', () => {
  it('covers the library buttons that stay on or off, and only those', () => {
    const toggles = LIBRARY.flatMap(({ key, action }) =>
      action && toggleOf({ action, libraryKey: key }) ? [key] : [],
    );

    expect(toggles).toEqual([
      'mute',
      'record_screen',
      'obs_stream',
      'obs_record',
      'obs_mute_mic',
      'obs_mute_desktop',
      'discord_mute',
      'discord_deafen',
    ]);
  });

  it('follows what the button does, not only where it came from', () => {
    expect(toggleOf({ action: { type: 'media', command: 'mute' } })).toBe('sound');
    expect(toggleOf({ action: hotkey, libraryKey: 'discord_mute' })).toBe('discord_mute');
    expect(toggleOf({ action: hotkey })).toBeNull();
    expect(toggleOf({ action: { type: 'media', command: 'next' }, libraryKey: 'mute' })).toBeNull();
    expect(
      toggleOf({ action: { type: 'open_url', url: 'https://a.com' }, libraryKey: 'obs_stream' }),
    ).toBeNull();
  });
});

import { expect, it } from 'vitest';
import { Presence } from '../src';

it('keeps someone online while one of the connections is open', () => {
  const presence = new Presence();
  presence.add('pc');
  presence.add('pc');

  presence.remove('pc');
  expect(presence.has('pc')).toBe(true);
  expect(presence.ids()).toEqual(['pc']);
  presence.remove('pc');
  expect(presence.has('pc')).toBe(false);
  presence.remove('pc');
  expect(presence.ids()).toEqual([]);
});

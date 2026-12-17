import { type Action, type Button, LIBRARY } from '@tapdeck/shared';
import { FakePlatformAdapter } from '../platform/fake-platform-adapter';
import { TogglesService } from './toggles.service';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const fromLibrary = (key: string) => {
  const action = LIBRARY.find((item) => item.key === key)?.action as Action;
  return { action, libraryKey: key } as Button;
};

const setup = () => {
  const adapter = new FakePlatformAdapter();
  const toggles = new TogglesService(adapter);
  const changed = jest.fn();
  toggles.changed.subscribe(changed);
  return { adapter, toggles, changed };
};

it('flips the state of a shortcut on each press', () => {
  const { toggles, changed } = setup();

  toggles.pressed(fromLibrary('discord_mute'));
  toggles.pressed(fromLibrary('obs_record'));
  expect(toggles.list()).toEqual(['discord_mute', 'obs_record']);

  toggles.pressed(fromLibrary('discord_mute'));
  toggles.pressed(fromLibrary('copy'));
  expect(toggles.list()).toEqual(['obs_record']);
  expect(changed).toHaveBeenCalledTimes(3);
});

it('reads the sound from Windows, including changes made there', async () => {
  const { adapter, toggles, changed } = setup();
  adapter.muted = true;
  toggles.phoneConnected();
  await jest.advanceTimersByTimeAsync(0);
  expect(toggles.list()).toEqual(['sound']);

  adapter.muted = false;
  await jest.advanceTimersByTimeAsync(1_000);

  expect(toggles.list()).toEqual([]);
  expect(changed).toHaveBeenCalledTimes(2);
});

it('reads the sound soon after a press', async () => {
  const { adapter, toggles } = setup();
  toggles.phoneConnected();
  await jest.advanceTimersByTimeAsync(0);

  await adapter.mediaKey('mute');
  toggles.pressed(fromLibrary('mute'));
  await jest.advanceTimersByTimeAsync(150);

  expect(toggles.list()).toEqual(['sound']);
});

it('reads nothing while no phone is connected', async () => {
  const { adapter, toggles } = setup();
  const read = jest.spyOn(adapter, 'isMuted');
  toggles.pressed(fromLibrary('mute'));
  await jest.advanceTimersByTimeAsync(5_000);
  expect(read).not.toHaveBeenCalled();

  toggles.phoneConnected();
  toggles.phoneConnected();
  toggles.phoneDisconnected();
  await jest.advanceTimersByTimeAsync(0);
  expect(read).toHaveBeenCalledTimes(1);

  toggles.phoneDisconnected();
  await jest.advanceTimersByTimeAsync(5_000);
  expect(read).toHaveBeenCalledTimes(1);
});

it('waits longer after a failed read, then recovers', async () => {
  const { adapter, toggles } = setup();
  adapter.muted = true;
  const read = jest
    .spyOn(adapter, 'isMuted')
    .mockRejectedValueOnce(new Error('no sound device'));
  toggles.phoneConnected();
  await jest.advanceTimersByTimeAsync(29_000);
  expect(read).toHaveBeenCalledTimes(1);

  await jest.advanceTimersByTimeAsync(1_000);
  expect(toggles.list()).toEqual(['sound']);
  toggles.onModuleDestroy();
});

import {
  createTempDatabase,
  linkedStore,
  type TempDatabase,
} from '../../test/temp-database';
import { ActionDispatcher } from '../actions/action-dispatcher';
import { ActivityOutbox } from '../activity/activity-outbox';
import { LayoutService } from '../layout/layout.service';
import { FakePlatformAdapter } from '../platform/fake-platform-adapter';
import { ButtonPressService } from './button-press.service';
import { TogglesService } from './toggles.service';

const VOLUME_UP = 'main-10';

let temp: TempDatabase;
beforeEach(() => {
  jest.useFakeTimers();
  temp = createTempDatabase();
});
afterEach(() => {
  jest.useRealTimers();
  temp.remove();
});

const setup = () => {
  const adapter = new FakePlatformAdapter();
  const activity = new ActivityOutbox(temp.db);
  const toggles = new TogglesService(adapter);
  const service = new ButtonPressService(
    new LayoutService(linkedStore(temp.db)),
    new ActionDispatcher(adapter),
    activity,
    toggles,
  );
  let request = 0;
  const press = (buttonId = VOLUME_UP, requestId = `request-${++request}`) =>
    service.press('device', { requestId, buttonId });
  return { activity, adapter, service, press, toggles };
};

it('runs the action saved for the button, ignoring anything else sent', async () => {
  const { adapter, service } = setup();

  const result = await service.press('device', {
    requestId: 'request-1',
    buttonId: VOLUME_UP,
    action: { type: 'system', command: 'sleep' },
  });

  expect(result.ok).toBe(true);
  expect(adapter.calls).toEqual([['mediaKey', 'volume_up']]);
});

it('runs a repeated request only once, with the same answer', async () => {
  const { adapter, press } = setup();

  const first = await press(VOLUME_UP, 'same-request');
  jest.advanceTimersByTime(1000);

  expect(await press(VOLUME_UP, 'same-request')).toBe(first);
  expect(adapter.calls).toHaveLength(1);

  jest.advanceTimersByTime(10_000);
  await press(VOLUME_UP, 'same-request');
  expect(adapter.calls).toHaveLength(2);
});

it('ignores a second press within the cooldown of the button', async () => {
  const { adapter, press } = setup();
  await press();

  expect(await press()).toMatchObject({ errorCode: 'RATE_LIMITED' });
  expect(await press('main-9')).toMatchObject({ ok: true });

  jest.advanceTimersByTime(150);
  expect(await press()).toMatchObject({ ok: true });
  expect(adapter.calls).toHaveLength(3);
});

it('limits how many presses a device can send per second', async () => {
  const { press } = setup();
  const ids = Array.from({ length: 11 }, (_, index) => `media-${index + 1}`);

  const results = await Promise.all(ids.map((id) => press(id)));

  expect(results.filter(({ ok }) => ok)).toHaveLength(10);
  expect(results.at(-1)).toMatchObject({ errorCode: 'RATE_LIMITED' });
});

it.each([
  ['an unknown button', { requestId: 'request-1', buttonId: 'x' }, 'NOT_FOUND'],
  ['an invalid payload', { buttonId: VOLUME_UP }, 'VALIDATION_ERROR'],
  ['no payload', undefined, 'VALIDATION_ERROR'],
])('refuses %s', async (_, payload, errorCode) => {
  const { adapter, service } = setup();

  expect(await service.press('device', payload)).toMatchObject({ errorCode });
  expect(adapter.calls).toEqual([]);
});

it('records what ran, without what the action does', async () => {
  const { activity, adapter, press } = setup();

  await press();
  await press(); // ainda no intervalo do botão: não executou, não registra
  jest.advanceTimersByTime(150);
  adapter.mediaKey = () => Promise.reject(new Error('boom'));
  await press();

  expect(activity.next().map(({ entry }) => entry)).toMatchObject([
    { deviceId: 'device', buttonLabel: 'Volume +', ok: true, errorCode: null },
    { deviceId: 'device', ok: false, errorCode: 'ACTION_FAILED' },
  ]);
  expect(JSON.stringify(activity.next())).not.toContain('volume_up');
});

it('changes the state of a toggle only when the action ran', async () => {
  const { adapter, press, toggles } = setup();
  const pressed = jest.spyOn(toggles, 'pressed');

  await press('main-11');
  jest.advanceTimersByTime(150);
  adapter.mediaKey = () => Promise.reject(new Error('boom'));
  await press('main-11');

  expect(pressed).toHaveBeenCalledTimes(1);
});

it('still answers the phone when the activity cannot be saved', async () => {
  const { press } = setup();
  temp.db.run('DROP TABLE activity_outbox');

  expect(await press()).toMatchObject({ ok: true });
});

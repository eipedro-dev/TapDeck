import { ActionDispatcher } from '../actions/action-dispatcher';
import { LayoutService } from '../layout/layout.service';
import { FakePlatformAdapter } from '../platform/fake-platform-adapter';
import { ButtonPressService } from './button-press.service';

const VOLUME_UP = 'main-10';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const setup = () => {
  const adapter = new FakePlatformAdapter();
  const service = new ButtonPressService(
    new LayoutService(),
    new ActionDispatcher(adapter),
  );
  let request = 0;
  const press = (buttonId = VOLUME_UP, requestId = `request-${++request}`) =>
    service.press('device', { requestId, buttonId });
  return { adapter, service, press };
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

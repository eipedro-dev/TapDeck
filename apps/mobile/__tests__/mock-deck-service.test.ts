import { LayoutSchema, type ConnectionStatus } from '@tapdeck/shared';
import { createMockDeckService, EXPIRED_CODE, INVALID_CODE } from '../src/mocks/mock-deck-service';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const settle = async <T>(promise: Promise<T>) => {
  const result = promise.catch((error: unknown) => error);
  await jest.runAllTimersAsync();
  return result;
};

it('serves a layout that respects the shared contract', async () => {
  const layout = await settle(createMockDeckService().getLayout());

  expect(LayoutSchema.safeParse(layout).success).toBe(true);
});

it('goes through connecting to connected after pairing, and reconnects after a drop', async () => {
  const service = createMockDeckService();
  const seen: ConnectionStatus[] = [];
  service.onStatus((status) => seen.push(status));

  await settle(service.pair('123456'));
  service.disconnect();
  service.connect();
  await jest.runAllTimersAsync();

  expect(seen).toEqual(['connecting', 'connected', 'offline', 'reconnecting', 'connected']);
  expect(service.getServerName()).toBe('PC-PEDRO');
});

it.each([
  [INVALID_CODE, 'PAIRING_INVALID'],
  [EXPIRED_CODE, 'PAIRING_EXPIRED'],
])('rejects the code %s with %s', async (code, expected) => {
  const service = createMockDeckService();

  expect(await settle(service.pair(code))).toMatchObject({ code: expected });
  expect(service.getServerName()).toBeNull();
});

it('refuses a press while offline', async () => {
  expect(await createMockDeckService().press('main-1')).toMatchObject({ ok: false });
});

it('does not connect again after the computer is forgotten', async () => {
  const service = createMockDeckService();
  await settle(service.pair('123456'));
  service.disconnect();
  service.connect();

  service.forget();
  await jest.runAllTimersAsync();

  expect(service.getStatus()).toBe('idle');
  expect(service.getServerName()).toBeNull();
});

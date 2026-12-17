import { LayoutSchema } from '@tapdeck/shared';
import type { ConnectionStatus } from '../src/core/deck-service';
import { createMockDeckService, WRONG_PASSWORD } from '../src/mocks/mock-deck-service';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const settle = async <T>(promise: Promise<T>) => {
  const result = promise.catch((error: unknown) => error);
  await jest.runAllTimersAsync();
  return result;
};

async function enterAndChoose() {
  const service = createMockDeckService();
  await settle(service.loginWithQr('demo'));
  const [pc] = (await settle(service.listPcs())) as Awaited<ReturnType<typeof service.listPcs>>;
  service.choosePc(pc!);
  return service;
}

it('serves a layout that respects the shared contract', async () => {
  const layout = await settle(createMockDeckService().getLayout());

  expect(LayoutSchema.safeParse(layout).success).toBe(true);
});

it('connects to the chosen computer, and reconnects after a drop', async () => {
  const service = await enterAndChoose();
  const seen: ConnectionStatus[] = [service.getStatus()];
  service.onChange(() => seen.push(service.getStatus()));

  await jest.runAllTimersAsync();
  service.disconnect();
  service.connect();
  await jest.runAllTimersAsync();

  expect(seen).toEqual(['connecting', 'connected', 'offline', 'reconnecting', 'connected']);
  expect(service.getPc()).toEqual({ id: 'pc-1', name: 'PC-PEDRO' });
});

it('refuses the password made to fail', async () => {
  const service = createMockDeckService();
  const input = { email: 'ana@example.com', password: WRONG_PASSWORD };

  expect(await settle(service.login(input))).toMatchObject({ code: 'UNAUTHORIZED' });
  expect(service.getAccount()).toBeNull();
});

it('refuses a press while offline', async () => {
  expect(await createMockDeckService().press('main-1')).toMatchObject({ ok: false });
});

it('does not connect after leaving the account', async () => {
  const service = await enterAndChoose();

  service.logout();
  await jest.runAllTimersAsync();

  expect(service.getStatus()).toBe('idle');
  expect(service.getAccount()).toBeNull();
  expect(service.getPc()).toBeNull();
});

it('turns the mute on and off', async () => {
  const service = await enterAndChoose();
  await jest.runAllTimersAsync();

  await settle(service.press('main-11'));
  expect(service.getActiveToggles()).toEqual(['sound']);
  await settle(service.press('main-11'));
  await settle(service.press('main-10'));
  expect(service.getActiveToggles()).toEqual([]);
});

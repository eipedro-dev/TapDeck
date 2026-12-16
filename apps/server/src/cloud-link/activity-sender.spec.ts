import { DEFAULT_LAYOUT, type PcActivity } from '@tapdeck/shared';
import {
  createTempDatabase,
  linkedStore,
  type TempDatabase,
} from '../../test/temp-database';
import { ActivityOutbox } from '../activity/activity-outbox';
import type { LinkStore } from '../database/link-store';
import { ActivitySender } from './activity-sender';
import { type CloudClient, CloudError } from './cloud-client';
import { DEFAULT_DELAYS } from './delays';

const BUTTON = DEFAULT_LAYOUT.pages[0]!.buttons[0]!;

let temp: TempDatabase;
let store: LinkStore;
let outbox: ActivityOutbox;
beforeEach(() => {
  jest.useFakeTimers();
  temp = createTempDatabase();
  store = linkedStore(temp.db);
  outbox = new ActivityOutbox(temp.db);
});
afterEach(() => {
  jest.useRealTimers();
  temp.remove();
});

const press = (times = 1) => {
  for (let time = 0; time < times; time += 1) {
    outbox.record('a10', BUTTON, { ok: true, durationMs: 4 });
  }
};
const createSender = () => {
  const sendActivity = jest.fn<Promise<void>, [string, PcActivity[]]>(() =>
    Promise.resolve(),
  );
  const client = { sendActivity } as unknown as CloudClient;
  const sender = new ActivitySender(outbox, store, client, DEFAULT_DELAYS);
  return { sendActivity, sender };
};

it('sends the presses together, after a short wait', async () => {
  const { sendActivity } = createSender();

  press(3);
  expect(sendActivity).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(DEFAULT_DELAYS.activityMs);

  expect(sendActivity).toHaveBeenCalledTimes(1);
  expect(sendActivity.mock.calls[0]?.[1]).toHaveLength(3);
  expect(outbox.next()).toEqual([]);
});

it('splits a long queue, from the oldest', async () => {
  const { sendActivity, sender } = createSender();
  press(150);

  await sender.flush();

  expect(sendActivity.mock.calls.map(([, entries]) => entries.length)).toEqual([
    100, 50,
  ]);
});

it('keeps the presses when the cloud is away and sends the same ones later', async () => {
  const { sendActivity, sender } = createSender();
  sendActivity.mockRejectedValueOnce(new CloudError('OFFLINE'));
  press();

  await sender.flush();
  expect(outbox.next()).toHaveLength(1);
  await jest.advanceTimersByTimeAsync(DEFAULT_DELAYS.retryMs);

  const [first, second] = sendActivity.mock.calls;
  expect(second).toEqual(first);
  expect(outbox.next()).toEqual([]);
});

it('drops what the cloud will never accept', async () => {
  const { sendActivity, sender } = createSender();
  sendActivity.mockRejectedValueOnce(new CloudError('VALIDATION_ERROR'));
  press();

  await sender.flush();

  expect(outbox.next()).toEqual([]);
});

it('never tells one account what was pressed in another', async () => {
  const { sendActivity, sender } = createSender();
  press();

  store.clear();
  store.saveLink('another-account-'.padEnd(43, 'x'));
  await sender.flush();

  expect(sendActivity).not.toHaveBeenCalled();
});

it('forgets the oldest when the cloud is away for too long', () => {
  press(5_001);
  const [oldest] = outbox.next();
  expect(oldest?.seq).toBe(2);
});

it('stops with the program', async () => {
  const { sendActivity, sender } = createSender();
  press();
  sender.onApplicationShutdown();
  await jest.advanceTimersByTimeAsync(60_000);
  expect(sendActivity).not.toHaveBeenCalled();
});

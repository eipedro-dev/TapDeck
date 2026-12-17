import { type ActivityEntry, DEFAULT_LAYOUT } from '@tapdeck/shared';
import {
  createTempDatabase,
  type TempDatabase,
} from '../../test/temp-database';
import { DeviceRepository } from '../devices/device.repository';
import { ActivityService } from './activity.service';

const DAY_MS = 24 * 60 * 60_000;
const [BUTTON] = DEFAULT_LAYOUT.pages[0]!.buttons;

let temp: TempDatabase;
let activity: ActivityService;
beforeEach(() => {
  jest.useFakeTimers();
  temp = createTempDatabase();
  activity = new ActivityService(temp.db);
});
afterEach(() => {
  jest.useRealTimers();
  temp.remove();
});

const record = (deviceId: string | null = null) =>
  activity.record(deviceId, BUTTON!, { ok: true, durationMs: 4 });

it('announces each press with the name of the device', () => {
  new DeviceRepository(temp.db).add({
    id: 'a10',
    name: 'Galaxy A10',
    tokenHash: 'hash',
    createdAt: 1,
  });
  const entries: ActivityEntry[] = [];
  activity.added.subscribe((entry) => entries.push(entry));

  record('a10');
  record();

  expect(entries).toMatchObject([
    { deviceName: 'Galaxy A10', buttonLabel: 'Chrome', actionType: 'open_app' },
    { deviceId: null, deviceName: null },
  ]);
});

it('never stores what the action does', () => {
  record();

  expect(JSON.stringify(activity.list({}))).not.toContain('chrome.exe');
});

it('lists from the newest, page by page', () => {
  for (let press = 0; press < 5; press += 1) record();

  const first = activity.list({ limit: 2 });
  const second = activity.list({ limit: 2, cursor: first.nextCursor! });
  const last = activity.list({ limit: 2, cursor: second.nextCursor! });

  expect(first.items.map(({ id }) => id)).toEqual([5, 4]);
  expect(second.items.map(({ id }) => id)).toEqual([3, 2]);
  expect(last).toMatchObject({ items: [{ id: 1 }], nextCursor: null });
});

it('forgets what is older than 30 days', () => {
  record();
  jest.advanceTimersByTime(29 * DAY_MS);
  record();
  jest.advanceTimersByTime(2 * DAY_MS);
  record();

  expect(activity.list({ limit: 10 }).items.map(({ id }) => id)).toEqual([
    3, 2,
  ]);
});

import type { ActivityEntry, PcActivity } from '@tapdeck/shared';
import { createTempDatabase } from '../../test/temp-database';
import type { AppDatabase } from '../database/database';
import { devices } from '../database/schema';
import { ActivityService } from './activity.service';

const DAY_MS = 24 * 60 * 60_000;

let db: AppDatabase;
let activity: ActivityService;
let added: { userId: string; entry: ActivityEntry }[];

const press = (id: string, change: Partial<PcActivity> = {}): PcActivity => ({
  id,
  deviceId: 'a10',
  buttonId: 'b1',
  buttonLabel: id,
  actionType: 'media',
  ok: true,
  errorCode: null,
  durationMs: 4,
  at: Date.now(),
  ...change,
});
const labelsOf = (items: ActivityEntry[]) =>
  items.map(({ buttonLabel }) => buttonLabel);

beforeEach(async () => {
  db = await createTempDatabase();
  await db.insert(devices).values({
    id: 'a10',
    userId: 'ana',
    name: 'A10 da Ana',
    tokenHash: 'hash',
    createdAt: 1,
  });
  activity = new ActivityService(db);
  added = [];
  activity.added.subscribe((event) => added.push(event));
});
afterEach(() => {
  jest.restoreAllMocks();
  db.$client.close();
});

it('lists from newest to oldest, page by page', async () => {
  await activity.record(
    'ana',
    ['1', '2', '3'].map((id) => press(id)),
  );

  const first = await activity.list('ana', { limit: 2 });
  expect(labelsOf(first.items)).toEqual(['3', '2']);
  const last = await activity.list('ana', {
    limit: 2,
    cursor: first.nextCursor ?? undefined,
  });
  expect(labelsOf(last.items)).toEqual(['1']);
  expect(last.nextCursor).toBeNull();
});

it('announces each press once, even if the PC sends it again', async () => {
  await activity.record('ana', [press('1'), press('2')]);
  await activity.record('ana', [press('2'), press('3')]);
  await activity.record('ana', [press('3')]);

  expect(labelsOf(added.map(({ entry }) => entry))).toEqual(['1', '2', '3']);
  expect((await activity.list('ana', { limit: 10 })).items).toHaveLength(3);
});

it('shows each account only its own presses and phone names', async () => {
  await activity.record('ana', [press('1')]);
  // O PC da Bia diz que foi o celular da Ana: o nome dele não pode aparecer para ela.
  await activity.record('bia', [press('1')]);

  const [anas] = (await activity.list('ana', { limit: 10 })).items;
  const bias = (await activity.list('bia', { limit: 10 })).items;
  expect(anas?.deviceName).toBe('A10 da Ana');
  expect(bias).toHaveLength(1);
  expect(bias[0]?.deviceName).toBeNull();
  expect(added.map(({ userId }) => userId)).toEqual(['ana', 'bia']);
});

it('forgets after thirty days, even from a PC with the wrong clock', async () => {
  const now = Date.now();
  const clock = jest.spyOn(Date, 'now').mockReturnValue(now);
  await activity.record('ana', [press('future', { at: now + 365 * DAY_MS })]);

  clock.mockReturnValue(now + 31 * DAY_MS);
  await activity.record('ana', [press('new')]);

  const { items } = await activity.list('ana', { limit: 10 });
  expect(labelsOf(items)).toEqual(['new']);
});

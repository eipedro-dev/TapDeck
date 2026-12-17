import { eq } from 'drizzle-orm';
import { createTempDatabase } from '../../test/temp-database';
import type { AppConfig } from '../config/config';
import type { AppDatabase } from '../database/database';
import { devices, sessions as sessionsTable } from '../database/schema';
import { ACCESS_TTL_MS, AccessTokens } from './access-token';
import { SessionRepository } from './session.repository';
import {
  REFRESH_GRACE_MS,
  SESSION_TTL_MS,
  type SessionsEnded,
  SessionsService,
} from './sessions.service';

const DAY_MS = 24 * 60 * 60_000;
const ENDED = expect.objectContaining({ code: 'UNAUTHORIZED' }) as Error;

let db: AppDatabase;
let sessions: SessionsService;
let ended: SessionsEnded[];
let now: number;

const openService = () =>
  new SessionsService(
    new SessionRepository(db),
    new AccessTokens({
      jwtSecret: 'a-secret-used-only-in-the-tests!!',
    } as AppConfig),
  );
const sessionIdOf = (refreshToken: string) => refreshToken.split('.')[0] ?? '';

beforeEach(async () => {
  now = Date.now();
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  db = await createTempDatabase();
  sessions = openService();
  ended = [];
  sessions.ended.subscribe((event) => ended.push(event));
});
afterEach(() => {
  jest.restoreAllMocks();
  db.$client.close();
});

it('keeps only the hash of the refresh token', async () => {
  const { refreshToken } = await sessions.open('ana');
  const [, secret = ''] = refreshToken.split('.');

  const stored = await db.select().from(sessionsTable);

  expect(stored).toHaveLength(1);
  expect(secret).not.toBe('');
  expect(JSON.stringify(stored)).not.toContain(secret);
});

it('changes the refresh token at each use and keeps the session', async () => {
  const first = await sessions.open('ana');
  const second = await sessions.refresh(first.refreshToken, 'web');
  const third = await sessions.refresh(second.refreshToken, 'web');

  expect(new Set([first, second, third].map((t) => t.refreshToken)).size).toBe(
    3,
  );
  expect(await sessions.authenticate(third.accessToken)).toEqual({
    userId: 'ana',
    sessionId: sessionIdOf(first.refreshToken),
    kind: 'web',
  });
});

it('gives the same answer to tabs that renew together', async () => {
  const { refreshToken } = await sessions.open('ana');

  const answers = await Promise.all([
    sessions.refresh(refreshToken, 'web'),
    sessions.refresh(refreshToken, 'web'),
  ]);
  now += REFRESH_GRACE_MS - 1;
  const late = await sessions.refresh(refreshToken, 'web');

  expect(
    new Set([...answers, late].map((tokens) => tokens.refreshToken)).size,
  ).toBe(1);
  expect(ended).toEqual([]);
});

it('ends the session for everyone when an old refresh token returns', async () => {
  const stolen = await sessions.open('ana');
  const current = await sessions.refresh(stolen.refreshToken, 'web');
  now += REFRESH_GRACE_MS + 1;

  await expect(sessions.refresh(stolen.refreshToken, 'web')).rejects.toEqual(
    ENDED,
  );

  await expect(sessions.refresh(current.refreshToken, 'web')).rejects.toEqual(
    ENDED,
  );
  expect(await sessions.authenticate(current.accessToken)).toBeUndefined();
  expect(ended).toEqual([
    { userId: 'ana', sessionIds: [sessionIdOf(stolen.refreshToken)] },
  ]);
});

it('detects the reuse even after a restart', async () => {
  const stolen = await sessions.open('ana');
  const current = await sessions.refresh(stolen.refreshToken, 'web');
  const restarted = openService();

  await expect(restarted.refresh(stolen.refreshToken, 'web')).rejects.toEqual(
    ENDED,
  );
  await expect(restarted.refresh(current.refreshToken, 'web')).rejects.toEqual(
    ENDED,
  );
});

it('lasts while it is used, and ends without use', async () => {
  let { refreshToken } = await sessions.open('ana');
  for (let times = 0; times < 3; times += 1) {
    now += SESSION_TTL_MS.web - DAY_MS;
    ({ refreshToken } = await sessions.refresh(refreshToken, 'web'));
  }

  now += SESSION_TTL_MS.web;
  await expect(sessions.refresh(refreshToken, 'web')).rejects.toEqual(ENDED);
});

it('refuses what is not a refresh token of that kind', async () => {
  const { refreshToken } = await sessions.open('ana');

  await expect(sessions.refresh('', 'web')).rejects.toEqual(ENDED);
  await expect(sessions.refresh('x.y', 'web')).rejects.toEqual(ENDED);
  await expect(sessions.refresh(refreshToken, 'mobile')).rejects.toEqual(ENDED);
});

it('refuses the access token as soon as the session ends', async () => {
  const { accessToken } = await sessions.open('ana');
  const session = await sessions.authenticate(accessToken);

  await sessions.end(session!);

  expect(await sessions.authenticate(accessToken)).toBeUndefined();
  now += ACCESS_TTL_MS;
  expect(await sessions.authenticate(accessToken)).toBeUndefined();
});

it('ends the others of the same account and keeps the current one', async () => {
  const [current, other, bia] = [
    await sessions.open('ana'),
    await sessions.open('ana'),
    await sessions.open('bia'),
  ];

  await sessions.endOthers('ana', sessionIdOf(current.refreshToken));

  expect(await sessions.authenticate(other.accessToken)).toBeUndefined();
  expect(await sessions.authenticate(current.accessToken)).toBeDefined();
  expect(await sessions.authenticate(bia.accessToken)).toBeDefined();
});

describe('phone', () => {
  const revokedAt = async () => {
    const [device] = await db
      .select()
      .from(devices)
      .where(eq(devices.id, 'a10'));
    return device?.revokedAt;
  };
  beforeEach(() =>
    db.insert(devices).values({
      id: 'a10',
      userId: 'ana',
      name: 'A10',
      tokenHash: 'hash',
      createdAt: now,
    }),
  );

  it('loses its access to the PC together with the session', async () => {
    await sessions.open('ana', 'a10');
    await sessions.endOfDevice('ana', 'a10');

    expect(await revokedAt()).toBe(now);
  });

  it('keeps working with the PC when only the cloud session expires', async () => {
    await sessions.open('ana', 'a10');
    now += SESSION_TTL_MS.mobile + 1;
    await sessions.open('bia');

    expect(await db.select().from(sessionsTable)).toHaveLength(1);
    expect(await revokedAt()).toBeNull();
  });
});

import {
  createTempDatabase,
  type TempDatabase,
} from '../../test/temp-database';
import { readSetting } from '../database/database';
import { adminSessions } from '../database/schema';
import { AttemptLock } from './attempt-lock';
import { AuthService, SESSION_TTL_MS } from './auth.service';
import { hashPin, matchesPin } from './pin-hash';
import { readSessionCookie } from './session-cookie';

const PIN = '246810';

describe('AttemptLock', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('locks after five attempts and doubles the wait at each new one', () => {
    const lock = new AttemptLock();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(lock.begin('network')).toBe(0);
    }

    expect(lock.begin('network')).toBe(30_000);
    jest.advanceTimersByTime(30_000);
    expect(lock.begin('network')).toBe(0);
    expect(lock.begin('network')).toBe(60_000);
  });

  it('never waits more than 15 minutes', () => {
    const lock = new AttemptLock();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      lock.begin('network');
      jest.advanceTimersByTime(15 * 60_000);
    }
    lock.begin('network');

    expect(lock.begin('network')).toBe(15 * 60_000);
  });

  it('counts each source on its own and forgets after a success', () => {
    const lock = new AttemptLock();
    for (let attempt = 0; attempt < 5; attempt += 1) lock.begin('network');

    expect(lock.begin('this-pc')).toBe(0);
    lock.succeed('network');
    expect(lock.begin('network')).toBe(0);
  });
});

describe('PIN hash', () => {
  it('accepts only the same PIN and never repeats a hash', async () => {
    const hash = await hashPin(PIN);

    expect(await matchesPin(PIN, hash)).toBe(true);
    expect(await matchesPin('246811', hash)).toBe(false);
    expect(await matchesPin(PIN, 'broken')).toBe(false);
    expect(await hashPin(PIN)).not.toBe(hash);
  });
});

describe('readSessionCookie', () => {
  it('finds the session among other cookies', () => {
    expect(readSessionCookie('a=1; tapdeck_session=abc-_9; b=2')).toBe(
      'abc-_9',
    );
    expect(readSessionCookie('not_tapdeck_session=abc')).toBeUndefined();
    expect(readSessionCookie(undefined)).toBeUndefined();
  });
});

describe('AuthService', () => {
  let temp: TempDatabase;
  let auth: AuthService;
  beforeEach(() => {
    temp = createTempDatabase();
    auth = new AuthService(temp.db);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    temp.remove();
  });

  it('stores neither the PIN nor the session token', async () => {
    const token = await auth.setupPin(PIN);

    expect(readSetting(temp.db, 'admin_pin_hash')).not.toContain(PIN);
    const stored = JSON.stringify(temp.db.select().from(adminSessions).all());
    expect(stored).not.toContain(token);
  });

  it('keeps the first PIN when two arrive together', async () => {
    const results = await Promise.allSettled([
      auth.setupPin(PIN),
      auth.setupPin('999999'),
    ]);

    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(
      1,
    );
  });

  it('refuses to log in before there is a PIN', async () => {
    await expect(auth.login(PIN, 'this-pc')).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });

  it('holds a burst of parallel guesses to the limit', async () => {
    await auth.setupPin(PIN);

    const guesses = await Promise.allSettled(
      Array.from({ length: 8 }, () => auth.login('000000', 'network')),
    );

    const codes = guesses.map(
      (guess) =>
        guess.status === 'rejected' && (guess.reason as { code: string }).code,
    );
    expect(codes.filter((code) => code === 'UNAUTHORIZED')).toHaveLength(5);
    expect(codes.filter((code) => code === 'RATE_LIMITED')).toHaveLength(3);
    // Quem está no PC continua entrando.
    expect(auth.isValidSession(await auth.login(PIN, 'this-pc'))).toBe(true);
  });

  it('ends the session after 30 days and cleans the old ones', async () => {
    const token = await auth.setupPin(PIN);
    const later = Date.now() + SESSION_TTL_MS + 1;
    jest.spyOn(Date, 'now').mockReturnValue(later);

    expect(auth.isValidSession(token)).toBe(false);
    await auth.login(PIN, 'this-pc');
    expect(temp.db.select().from(adminSessions).all()).toHaveLength(1);
  });

  it('asks for the current PIN before changing it', async () => {
    const token = await auth.setupPin(PIN);

    await expect(
      auth.changePin({ currentPin: '000000', newPin: '135791' }, 'this-pc'),
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(auth.isValidSession(token)).toBe(true);

    const renewed = await auth.changePin(
      { currentPin: PIN, newPin: '135791' },
      'this-pc',
    );
    expect(auth.isValidSession(token)).toBe(false);
    expect(auth.isValidSession(renewed)).toBe(true);
  });
});

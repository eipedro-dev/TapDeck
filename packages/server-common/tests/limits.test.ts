import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AttemptLock, RateLimiter } from '../src';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('AttemptLock', () => {
  it('locks after five attempts and doubles the wait at each new one', () => {
    const lock = new AttemptLock();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(lock.begin('network')).toBe(0);
    }

    expect(lock.begin('network')).toBe(30_000);
    vi.advanceTimersByTime(30_000);
    expect(lock.begin('network')).toBe(0);
    expect(lock.begin('network')).toBe(60_000);
  });

  it('never waits more than 15 minutes', () => {
    const lock = new AttemptLock();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      lock.begin('network');
      vi.advanceTimersByTime(15 * 60_000);
    }
    lock.begin('network');

    expect(lock.begin('network')).toBe(15 * 60_000);
  });

  it('starts over after an hour without attempts', () => {
    const lock = new AttemptLock();
    for (let attempt = 0; attempt < 4; attempt += 1) lock.begin('network');
    vi.advanceTimersByTime(60 * 60_000);

    expect(lock.begin('network')).toBe(0);
    expect(lock.begin('network')).toBe(0);
  });

  it('counts each source on its own and forgets after a success', () => {
    const lock = new AttemptLock();
    for (let attempt = 0; attempt < 5; attempt += 1) lock.begin('network');

    expect(lock.begin('this-pc')).toBe(0);
    lock.succeed('network');
    expect(lock.begin('network')).toBe(0);
  });
});

describe('RateLimiter', () => {
  it('limits each key on its own and starts over after the window', () => {
    const limiter = new RateLimiter(2, 1000);

    expect([1, 2, 3].map(() => limiter.allow('a'))).toEqual([true, true, false]);
    expect(limiter.allow('b')).toBe(true);

    vi.advanceTimersByTime(1000);
    expect(limiter.allow('a')).toBe(true);
  });
});

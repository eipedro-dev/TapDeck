import type { IncomingMessage } from 'node:http';
import { KeyedQueue } from './keyed-queue';
import { OneTimeCodes } from './one-time-codes';
import { Presence } from './presence';
import { isSameOrigin } from './same-origin';

afterEach(() => jest.restoreAllMocks());

describe('KeyedQueue', () => {
  it('runs one task at a time for each key', async () => {
    const queue = new KeyedQueue();
    const steps: string[] = [];
    const task = (name: string) => async () => {
      steps.push(`${name} starts`);
      await new Promise((resolve) => setImmediate(resolve));
      steps.push(`${name} ends`);
    };

    await Promise.all([
      queue.run('ana', task('first')),
      queue.run('ana', task('second')),
      queue.run('bia', task('other')),
    ]);

    expect(steps.indexOf('second starts')).toBeGreaterThan(
      steps.indexOf('first ends'),
    );
    expect(steps.indexOf('other starts')).toBeLessThan(
      steps.indexOf('first ends'),
    );
  });

  it('continues after a task that fails', async () => {
    const queue = new KeyedQueue();
    const failed = queue.run('ana', () => Promise.reject(new Error('boom')));
    const next = queue.run('ana', () => Promise.resolve('done'));

    await expect(failed).rejects.toThrow('boom');
    expect(await next).toBe('done');
  });
});

describe('OneTimeCodes', () => {
  it('gives the value only once', () => {
    const codes = new OneTimeCodes<string>(1000);
    const { code } = codes.create('ana');

    expect(codes.take('other')).toBeUndefined();
    expect(codes.take(code)).toBe('ana');
    expect(codes.take(code)).toBeUndefined();
  });

  it('expires, and forgets the expired ones', () => {
    const codes = new OneTimeCodes<string>(1000);
    const clock = jest.spyOn(Date, 'now').mockReturnValue(0);
    const { code, expiresAt } = codes.create('ana');
    expect(expiresAt).toBe(1000);

    clock.mockReturnValue(1000);
    const { code: newer } = codes.create('bia');

    expect(codes.take(code)).toBeUndefined();
    expect(codes.take(newer)).toBe('bia');
  });
});

it('keeps someone online while one of the connections is open', () => {
  const presence = new Presence();
  presence.add('pc');
  presence.add('pc');

  presence.remove('pc');
  expect(presence.has('pc')).toBe(true);
  presence.remove('pc');
  expect(presence.has('pc')).toBe(false);
  presence.remove('pc');
  expect(presence.has('pc')).toBe(false);
});

describe('isSameOrigin', () => {
  const production = { origin: 'https://tapdeck.example', production: true };
  const development = { origin: 'http://localhost:3800', production: false };
  const asks = (method: string, headers: IncomingMessage['headers']) =>
    ({ method, headers }) as IncomingMessage;

  it('accepts the web itself', () => {
    const { origin } = production;
    expect(isSameOrigin(asks('POST', { origin }), production)).toBe(true);
  });

  it.each([
    'https://evil.example',
    'http://tapdeck.example',
    'https://tapdeck.example.evil.example',
    'null',
  ])('refuses %s', (origin) => {
    const host = new URL(production.origin).host;
    expect(isSameOrigin(asks('POST', { origin, host }), production)).toBe(
      false,
    );
  });

  it('accepts the phone and the PC, which send neither origin nor cookie', () => {
    expect(isSameOrigin(asks('POST', {}), production)).toBe(true);
  });

  it('does not let a request with cookies change anything without an origin', () => {
    const cookie = 'tapdeck_access=x';
    expect(isSameOrigin(asks('POST', { cookie }), production)).toBe(false);
    expect(isSameOrigin(asks('GET', { cookie }), production)).toBe(true);
  });

  it('accepts the Vite address only during development', () => {
    const vite = { origin: 'http://localhost:5173', host: 'localhost:5173' };
    expect(isSameOrigin(asks('POST', vite), development)).toBe(true);
    expect(isSameOrigin(asks('POST', vite), production)).toBe(false);
  });
});

import type { NextFunction, Request, Response } from 'express';
import { isPrivateAddress, privateNetworkOnly } from './private-network';
import { RateLimiter } from './rate-limiter';

describe('isPrivateAddress', () => {
  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.100.6',
    '::ffff:192.168.0.2',
  ])('accepts %s', (address) => {
    expect(isPrivateAddress(address)).toBe(true);
  });

  it.each([
    '8.8.8.8',
    '172.32.0.1',
    '192.169.0.1',
    '::ffff:8.8.8.8',
    '2001:db8::1',
    '',
    undefined,
  ])('refuses %s', (address) => {
    expect(isPrivateAddress(address)).toBe(false);
  });
});

describe('privateNetworkOnly', () => {
  const run = (remoteAddress: string) => {
    const req = {
      socket: { remoteAddress },
      // Cabeçalho forjado não pode contar.
      headers: { 'x-forwarded-for': '192.168.0.2' },
    } as unknown as Request;
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const next = jest.fn();
    privateNetworkOnly(
      req,
      { status } as unknown as Response,
      next as NextFunction,
    );
    return { next, status };
  };

  it('lets the local network through and refuses the rest', () => {
    expect(run('192.168.0.2').next).toHaveBeenCalled();

    const outside = run('8.8.8.8');
    expect(outside.next).not.toHaveBeenCalled();
    expect(outside.status).toHaveBeenCalledWith(403);
  });
});

describe('RateLimiter', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('limits each key on its own and starts over after the window', () => {
    const limiter = new RateLimiter(2, 1000);

    expect([1, 2, 3].map(() => limiter.allow('a'))).toEqual([
      true,
      true,
      false,
    ]);
    expect(limiter.allow('b')).toBe(true);

    jest.advanceTimersByTime(1000);
    expect(limiter.allow('a')).toBe(true);
  });
});

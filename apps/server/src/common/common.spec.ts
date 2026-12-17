import type { NextFunction, Request, Response } from 'express';
import type { NetworkInterfaceInfo } from 'node:os';
import { lanAddresses } from './lan-address';
import { isPrivateAddress, trustedRequestsOnly } from './private-network';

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
    'evil.example',
    '',
    undefined,
  ])('refuses %s', (address) => {
    expect(isPrivateAddress(address)).toBe(false);
  });
});

it('announces only addresses that the phone can reach', () => {
  const ipv4 = (address: string, internal = false) =>
    [{ family: 'IPv4', address, internal }] as NetworkInterfaceInfo[];

  expect(
    lanAddresses({
      'vEthernet (Default Switch)': ipv4('172.28.144.1'),
      Loopback: ipv4('127.0.0.1', true),
      Modem: ipv4('200.1.2.3'),
      Ethernet: ipv4('192.168.100.6'),
      'Wi-Fi': ipv4('192.168.100.7'),
    }),
  ).toEqual(['192.168.100.6', '192.168.100.7']);
});

describe('trustedRequestsOnly', () => {
  const run = (remoteAddress: string, headers: Record<string, string>) => {
    const req = { socket: { remoteAddress }, headers } as unknown as Request;
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const next = jest.fn();
    trustedRequestsOnly(
      req,
      { status } as unknown as Response,
      next as NextFunction,
    );
    return next.mock.calls.length === 1 ? 'accepted' : status.mock.calls[0];
  };
  const host = '192.168.0.9:3737';

  it.each([
    ['the phone, which sends no origin', '192.168.0.2', { host }],
    [
      'the phone socket, whose origin is the server itself',
      '192.168.0.2',
      { host, origin: `http://${host}` },
    ],
    ['a program on this PC', '127.0.0.1', { host: 'localhost:3737' }],
  ])('accepts %s', (_, address, headers) => {
    expect(run(address, headers)).toBe('accepted');
  });

  it.each([
    // Cabeçalho forjado não pode contar.
    [
      'an address outside the network',
      '8.8.8.8',
      { host, 'x-forwarded-for': '192.168.0.2' },
    ],
    [
      'a domain pointed at this PC (DNS rebinding)',
      '127.0.0.1',
      { host: 'evil.example:3737', origin: 'http://evil.example:3737' },
    ],
    [
      'another site open in the browser (CSRF)',
      '127.0.0.1',
      { host: 'localhost:3737', origin: 'https://evil.example' },
    ],
    [
      'another program of this PC, on another port',
      '127.0.0.1',
      { host: 'localhost:3737', origin: 'http://localhost:8080' },
    ],
    ['an opaque origin', '127.0.0.1', { host, origin: 'null' }],
    ['a request without host', '127.0.0.1', {}],
  ])('refuses %s', (_, address, headers) => {
    expect(run(address, headers as Record<string, string>)).toEqual([403]);
  });
});

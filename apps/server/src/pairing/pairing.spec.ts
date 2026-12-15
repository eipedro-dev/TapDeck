import { PAIRING_TTL_MS, parsePairingUrl } from '@tapdeck/shared';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { NetworkInterfaceInfo } from 'node:os';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import qrcode from 'qrcode-terminal';
import type { AppConfig } from '../config/config';
import { DeviceRepository } from '../devices/device.repository';
import { DevicesService } from '../devices/devices.service';
import { lanAddresses } from './lan-address';
import { PairingTerminal } from './pairing-terminal';
import { PairingService } from './pairing.service';

let config: AppConfig;
let devices: DevicesService;
let pairing: PairingService;

beforeEach(() => {
  jest.useFakeTimers();
  const dataDir = mkdtempSync(join(tmpdir(), 'tapdeck-'));
  config = { port: 3737, dataDir, adapter: 'fake', host: '192.168.0.9' };
  devices = new DevicesService(new DeviceRepository(config));
  pairing = new PairingService(devices);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  rmSync(config.dataDir, { recursive: true, force: true });
});

const claim = (code: string) => pairing.claim({ code, deviceName: 'A10' });
const errorOf = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
};

describe('PairingService', () => {
  it('exchanges the code for a token that identifies the device', () => {
    const { token, deviceId } = claim(pairing.createSession().code);

    expect(devices.authenticate(token)?.id).toBe(deviceId);
    expect(devices.authenticate(`${token}x`)).toBeUndefined();
  });

  it('accepts each code only once', () => {
    const { code } = pairing.createSession();
    claim(code);

    expect(errorOf(() => claim(code))).toMatchObject({
      code: 'PAIRING_INVALID',
    });
  });

  it('rejects an expired code', () => {
    const { code } = pairing.createSession();
    jest.advanceTimersByTime(PAIRING_TTL_MS);

    expect(errorOf(() => claim(code))).toMatchObject({
      code: 'PAIRING_EXPIRED',
    });
  });

  it('rejects a wrong code, and the old one after a new QR', () => {
    const { code: old } = pairing.createSession();
    pairing.createSession();

    for (const code of [old, 'x'.repeat(22)]) {
      expect(errorOf(() => claim(code))).toMatchObject({
        code: 'PAIRING_INVALID',
      });
    }
  });
});

describe('DeviceRepository', () => {
  const file = () => join(config.dataDir, 'devices.json');

  it('keeps devices across restarts without storing the token', () => {
    const { token, deviceId } = claim(pairing.createSession().code);

    const restarted = new DevicesService(new DeviceRepository(config));

    expect(restarted.authenticate(token)?.id).toBe(deviceId);
    expect(readFileSync(file(), 'utf8')).not.toContain(token);
  });

  it('refuses a corrupted file instead of dropping the devices', () => {
    writeFileSync(file(), '{ broken');

    expect(() => new DeviceRepository(config)).toThrow('está corrompido');
  });
});

describe('PairingTerminal', () => {
  const start = () => {
    const urls: string[] = [];
    jest.spyOn(qrcode, 'generate').mockImplementation(((
      url: string,
      _options: unknown,
      callback: (qr: string) => void,
    ) => {
      urls.push(url);
      callback('<qr>');
    }) as typeof qrcode.generate);
    const input = new PassThrough();
    const printed: string[] = [];
    new PairingTerminal(config, pairing).start(input, (text) =>
      printed.push(text),
    );
    return { input, urls, printed: () => printed.join('\n') };
  };

  it('shows a QR that pairs, without printing the code as text', () => {
    const { urls, printed } = start();
    const payload = parsePairingUrl(urls[0]);

    expect(payload).toMatchObject({ host: '192.168.0.9', port: 3737 });
    expect(printed()).toContain('<qr>');
    expect(printed()).not.toContain(payload?.code);
    expect(claim(payload?.code ?? '').token).toBeTruthy();
  });

  it('makes a new code on Enter', () => {
    const { input, urls } = start();

    input.emit('data', '\n');

    expect(urls).toHaveLength(2);
    expect(urls[1]).not.toBe(urls[0]);
  });
});

describe('lanAddresses', () => {
  const ipv4 = (address: string, internal = false) =>
    [{ family: 'IPv4', address, internal }] as NetworkInterfaceInfo[];

  it('skips virtual, internal and public addresses', () => {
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
});

import { hashSecret } from '@tapdeck/server-common';
import type { DevicePresence } from '@tapdeck/shared';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  createTempDatabase,
  type TempDatabase,
} from '../../test/temp-database';
import { DeviceRepository } from './device.repository';
import { DevicesService } from './devices.service';

const TOKEN = 't'.repeat(43);
const LEGACY = {
  id: 'a10',
  name: 'Galaxy A10',
  tokenHash: hashSecret(TOKEN),
  createdAt: 1,
};

let temp: TempDatabase;
beforeEach(() => {
  temp = createTempDatabase();
});
afterEach(() => temp.remove());

const openDevices = () =>
  new DevicesService(new DeviceRepository(temp.db), {
    port: 3737,
    dataDir: temp.dataDir,
    adapter: 'fake',
  });
const legacyFile = () => join(temp.dataDir, 'devices.json');

it('never stores the token', () => {
  const { token } = openDevices().register('A10');

  expect(JSON.stringify(new DeviceRepository(temp.db).list())).not.toContain(
    token,
  );
});

it('renames and revokes, and a revoked device stays out after a restart', () => {
  const devices = openDevices();
  const revoked: string[] = [];
  devices.revoked.subscribe((id) => revoked.push(id));
  const { id, token } = devices.register('A10');

  expect(devices.rename(id, 'Sala').name).toBe('Sala');
  devices.revoke(id);

  expect(revoked).toEqual([id]);
  expect(devices.list()).toEqual([]);
  expect(openDevices().authenticate(token)).toBeUndefined();
  expect(() => devices.rename(id, 'X')).toThrow(
    expect.objectContaining({ code: 'NOT_FOUND' }) as Error,
  );
});

it('stays online while any connection of the device is open', () => {
  const devices = openDevices();
  const { id } = devices.register('A10');
  const events: DevicePresence[] = [];
  devices.presence.subscribe((event) => events.push(event));

  // Na troca de rede, a conexão nova chega antes de a antiga cair.
  devices.connected(id);
  devices.connected(id);
  devices.disconnected(id);
  expect(devices.list()[0]?.online).toBe(true);
  devices.disconnected(id);

  expect(events.map(({ online }) => online)).toEqual([true, true, true, false]);
  expect(devices.list()[0]).toMatchObject({
    online: false,
    lastSeenAt: expect.any(Number) as number,
  });
});

describe('devices.json, from before the database', () => {
  it('is imported once and kept under another name', () => {
    const content = JSON.stringify([LEGACY]);
    writeFileSync(legacyFile(), content);

    const devices = openDevices();

    expect(devices.authenticate(TOKEN)?.name).toBe('Galaxy A10');
    expect(existsSync(legacyFile())).toBe(false);
    expect(readFileSync(`${legacyFile()}.importado`, 'utf8')).toBe(content);
  });

  it('does not bring a revoked device back if the file reappears', () => {
    writeFileSync(legacyFile(), JSON.stringify([LEGACY]));
    openDevices().revoke(LEGACY.id);
    writeFileSync(legacyFile(), JSON.stringify([LEGACY]));

    expect(openDevices().authenticate(TOKEN)).toBeUndefined();
  });

  it('stops the start when corrupted, without touching the file', () => {
    writeFileSync(legacyFile(), '{ broken');

    expect(openDevices).toThrow('está corrompido');
    expect(readFileSync(legacyFile(), 'utf8')).toBe('{ broken');
  });
});

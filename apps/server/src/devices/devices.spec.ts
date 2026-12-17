import { hashSecret } from '@tapdeck/server-common';
import { PHONE, PHONE_TOKEN, STATE } from '../../test/fake-cloud';
import {
  createTempDatabase,
  linkedStore,
  testConfig,
  type TempDatabase,
} from '../../test/temp-database';
import { LinkStore } from '../database/link-store';
import { DevicesService } from './devices.service';

let temp: TempDatabase;
beforeEach(() => {
  temp = createTempDatabase();
});
afterEach(() => temp.remove());

it('only knows the phones that the cloud listed for this account', () => {
  const devices = new DevicesService(linkedStore(temp.db));

  expect(devices.authenticate(PHONE_TOKEN)).toEqual(PHONE);
  expect(devices.authenticate('x'.repeat(43))).toBeUndefined();
  expect(devices.authenticate(PHONE.tokenHash)).toBeUndefined();
});

it('accepts nobody before being linked', () => {
  const devices = new DevicesService(new LinkStore(temp.db, testConfig()));

  expect(devices.authenticate(PHONE_TOKEN)).toBeUndefined();
  expect(devices.isAuthorized(PHONE)).toBe(false);
});

it('stops trusting a phone that left or that changed its token', () => {
  const store = linkedStore(temp.db);
  const devices = new DevicesService(store);
  expect(devices.isAuthorized(PHONE)).toBe(true);

  const renewed = { ...PHONE, tokenHash: hashSecret('another') };
  store.saveState({ ...STATE, devices: [renewed] });
  expect(devices.isAuthorized(PHONE)).toBe(false);

  store.saveState({ ...STATE, devices: [] });
  expect(devices.isAuthorized(renewed)).toBe(false);
});

it('tells which phones are connected', () => {
  const devices = new DevicesService(linkedStore(temp.db));
  const seen: string[][] = [];
  devices.presenceChanged.subscribe(() => seen.push(devices.connectedIds()));

  // Na troca de rede, a conexão nova chega antes de a antiga cair.
  devices.connected('a10');
  devices.connected('a10');
  devices.disconnected('a10');
  devices.disconnected('a10');

  expect(seen).toEqual([['a10'], ['a10'], ['a10'], []]);
});

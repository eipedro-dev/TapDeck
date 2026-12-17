import {
  EVENTS,
  LayoutSchema,
  PROTOCOL_VERSION,
  ServerHello,
} from '@tapdeck/shared';
import { rmSync } from 'node:fs';
import request from 'supertest';
import {
  type FakeCloud,
  PHONE,
  PHONE_TOKEN,
  STATE,
  startFakeCloud,
} from './fake-cloud';
import { createTempDir } from './temp-database';
import {
  nextEvent,
  outcomeOf,
  startServer,
  type TestServer,
  until,
} from './test-server';

// O caminho do celular, com o PC já vinculado à conta dele.

const OTHER_ACCOUNT_TOKEN = 'other-account-'.padEnd(43, 'y');

let dataDir: string;
let cloud: FakeCloud;
let server: TestServer;

beforeEach(async () => {
  dataDir = createTempDir();
  cloud = await startFakeCloud();
  cloud.approved = true;
  server = await startServer(dataDir, cloud.origin);
  server.links.start();
  await until(() => server.store.state !== null);
});
afterEach(async () => {
  await server.stop();
  await cloud.stop();
  rmSync(dataDir, { recursive: true, force: true });
});

const getLayout = (token: string) =>
  request(server.url).get('/api/layout').auth(token, { type: 'bearer' });
const press = (socket: ReturnType<TestServer['connectPhone']>, id: string) =>
  socket.timeout(2000).emitWithAck(EVENTS.buttonPress, {
    requestId: `request-${id}`,
    buttonId: id,
  }) as Promise<unknown>;

it('loads the deck, connects and runs a button', async () => {
  const { body } = await getLayout(PHONE_TOKEN).expect(200);
  expect(LayoutSchema.parse(body)).toEqual(STATE.layout);

  const socket = server.connectPhone();
  const hello = ServerHello.parse(await nextEvent(socket, EVENTS.serverHello));
  expect(hello).toMatchObject({ pcId: 'pc-1', serverName: 'PC da sala' });
  server.adapter.calls.length = 0;

  expect(await press(socket, 'main-10')).toMatchObject({ ok: true });

  expect(server.adapter.calls).toEqual([['mediaKey', 'volume_up']]);
  await until(() => cloud.activity.length === 1);
  expect(cloud.activity[0]).toMatchObject({
    deviceId: PHONE.id,
    buttonLabel: 'Volume +',
    ok: true,
    errorCode: null,
  });
});

it('tells every phone what is on, also the ones that connect later', async () => {
  const socket = server.connectPhone();
  expect(await nextEvent(socket, EVENTS.togglesChanged)).toEqual({
    active: [],
  });
  const changed = nextEvent(socket, EVENTS.togglesChanged);

  await press(socket, 'main-11');

  expect(await changed).toEqual({ active: ['sound'] });
  const later = server.connectPhone();
  expect(await nextEvent(later, EVENTS.togglesChanged)).toEqual({
    active: ['sound'],
  });
});

it('refuses a phone of another account, an unknown one and an old app', async () => {
  const protocolVersion = PROTOCOL_VERSION;
  const tryWith = (auth: object) => outcomeOf(server.connectPhone(auth));

  expect(await tryWith({ token: OTHER_ACCOUNT_TOKEN, protocolVersion })).toBe(
    'UNAUTHORIZED',
  );
  expect(await tryWith({})).toBe('UNAUTHORIZED');
  expect(await tryWith({ token: PHONE_TOKEN, protocolVersion: 1 })).toBe(
    'PROTOCOL_MISMATCH',
  );
  // O hash que fica guardado não serve de token.
  expect(await tryWith({ token: PHONE.tokenHash, protocolVersion })).toBe(
    'UNAUTHORIZED',
  );

  await getLayout(OTHER_ACCOUNT_TOKEN).expect(401);
  const { body } = await request(server.url).get('/api/layout').expect(401);
  expect(body).toMatchObject({ code: 'UNAUTHORIZED' });
});

it('shows the new deck to the phone as soon as it changes on the web', async () => {
  const socket = server.connectPhone();
  await outcomeOf(socket);
  const changed = nextEvent(socket, EVENTS.layoutChanged);

  cloud.change({ layout: { revision: 9, pages: [] } });

  expect(await changed).toEqual({ revision: 9 });
  expect((await getLayout(PHONE_TOKEN)).body).toEqual({
    revision: 9,
    pages: [],
  });
});

it('drops a phone removed from the account at once', async () => {
  const socket = server.connectPhone();
  await outcomeOf(socket);
  await until(() => cloud.devices.at(-1)?.[0] === PHONE.id);
  const dropped = nextEvent(socket, 'disconnect');

  cloud.change({ devices: [] });

  await dropped;
  expect(await outcomeOf(server.connectPhone())).toBe('UNAUTHORIZED');
  await until(() => cloud.devices.at(-1)?.length === 0);
});

it('drops a phone that signed in again and changed its token', async () => {
  const socket = server.connectPhone();
  await outcomeOf(socket);
  const dropped = nextEvent(socket, 'disconnect');

  cloud.change({ devices: [{ ...PHONE, tokenHash: 'a'.repeat(64) }] });

  await dropped;
});

it('answers only what the phone needs', async () => {
  await request(server.url).get('/api/health').expect(200, { ok: true });
  for (const path of ['/', '/api/devices', '/api/auth/state', '/api/pages']) {
    await request(server.url).get(path).expect(404);
  }
  const { body } = await request(server.url).post('/api/layout').expect(404);
  expect(body).toMatchObject({ code: 'NOT_FOUND' });
});

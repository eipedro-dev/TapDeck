import {
  DEFAULT_LAYOUT,
  EVENTS,
  LayoutSchema,
  NAMESPACES,
  PROTOCOL_VERSION,
  ServerHello,
} from '@tapdeck/shared';
import { rmSync } from 'node:fs';
import request from 'supertest';
import { createTempDir } from './temp-database';
import {
  nextEvent,
  outcomeOf,
  startServer,
  type TestServer,
} from './test-server';

// O caminho inteiro do celular.

let dataDir: string;
let server: TestServer;

beforeEach(async () => {
  dataDir = createTempDir();
  server = await startServer(dataDir);
});
afterEach(async () => {
  await server.stop();
  rmSync(dataDir, { recursive: true, force: true });
});

const claim = (body: object) =>
  request(server.url).post('/api/pairing/claim').send(body);
const connect = (auth: object) => server.connect(NAMESPACES.device, { auth });

it('pairs, loads the layout, connects and runs a button', async () => {
  const { token } = await server.pair();

  const layout = await request(server.url)
    .get('/api/layout')
    .set('Authorization', `Bearer ${token}`)
    .expect(200);
  expect(LayoutSchema.parse(layout.body).pages).toHaveLength(
    DEFAULT_LAYOUT.pages.length,
  );

  const socket = connect({ token, protocolVersion: PROTOCOL_VERSION });
  const hello = await nextEvent(socket, EVENTS.serverHello);
  expect(ServerHello.parse(hello).revision).toBe(DEFAULT_LAYOUT.revision);

  const ack: unknown = await socket
    .timeout(2000)
    .emitWithAck(EVENTS.buttonPress, {
      requestId: 'request-1',
      buttonId: 'main-10',
    });

  expect(ack).toMatchObject({ ok: true });
  expect(server.adapter.calls).toEqual([['mediaKey', 'volume_up']]);
});

it('refuses a socket without a valid token or with another protocol', async () => {
  const { token } = await server.pair();
  const protocolVersion = PROTOCOL_VERSION;

  expect(await outcomeOf(connect({}))).toBe('UNAUTHORIZED');
  expect(
    await outcomeOf(connect({ token: 'x'.repeat(43), protocolVersion })),
  ).toBe('UNAUTHORIZED');
  expect(await outcomeOf(connect({ token, protocolVersion: 999 }))).toBe(
    'PROTOCOL_MISMATCH',
  );
});

it('refuses the layout without a valid token', async () => {
  const { body } = await request(server.url).get('/api/layout').expect(401);
  expect(body).toMatchObject({ code: 'UNAUTHORIZED' });

  await request(server.url)
    .get('/api/layout')
    .set('Authorization', `Bearer ${'x'.repeat(43)}`)
    .expect(401);
});

it('answers errors with a stable code', async () => {
  const invalid = await claim({ code: 'short', deviceName: 'A10' }).expect(400);
  expect(invalid.body).toMatchObject({ code: 'VALIDATION_ERROR' });

  const wrong = await claim({ code: 'x'.repeat(22), deviceName: 'A10' });
  expect(wrong.body).toMatchObject({ code: 'PAIRING_INVALID' });

  const missing = await request(server.url).get('/api/nope').expect(404);
  expect(missing.body).toMatchObject({ code: 'NOT_FOUND' });

  await request(server.url).get('/api/health').expect(200, { ok: true });
});

it('limits pairing attempts', async () => {
  const codes: number[] = [];
  for (let attempt = 0; attempt < 11; attempt += 1) {
    const { status } = await claim({
      code: 'x'.repeat(22),
      deviceName: 'A10',
    });
    codes.push(status);
  }

  expect(codes.at(-2)).toBe(400);
  expect(codes.at(-1)).toBe(429);
});

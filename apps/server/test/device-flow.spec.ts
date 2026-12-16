import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import {
  DEFAULT_LAYOUT,
  EVENTS,
  LayoutSchema,
  NAMESPACES,
  PairingClaimResult,
  PROTOCOL_VERSION,
  ServerHello,
} from '@tapdeck/shared';
import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { PairingService } from '../src/pairing/pairing.service';
import type { FakePlatformAdapter } from '../src/platform/fake-platform-adapter';
import { PLATFORM_ADAPTER } from '../src/platform/platform-adapter';

// O caminho inteiro do celular, com HTTP e Socket.IO de verdade e o Windows simulado.

let app: NestExpressApplication;
let url: string;
let dataDir: string;
const sockets: Socket[] = [];

beforeEach(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'tapdeck-'));
  const module = await Test.createTestingModule({
    imports: [AppModule.forRoot({ port: 0, dataDir, adapter: 'fake' })],
  }).compile();
  app = module.createNestApplication<NestExpressApplication>({ logger: false });
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  const { port } = app.getHttpServer().address() as AddressInfo;
  url = `http://127.0.0.1:${port}`;
});

afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.disconnect();
  await app.close();
  rmSync(dataDir, { recursive: true, force: true });
});

const claim = (body: object) =>
  request(url).post('/api/pairing/claim').send(body);
const pair = async () => {
  const { code } = app.get(PairingService, { strict: false }).createSession();
  const { body } = await claim({ code, deviceName: 'A10' }).expect(200);
  return PairingClaimResult.parse(body);
};
const connect = (auth: object) => {
  const socket = io(`${url}${NAMESPACES.device}`, {
    auth,
    transports: ['websocket'],
    reconnection: false,
  });
  sockets.push(socket);
  return socket;
};
const refusalOf = (auth: object) =>
  new Promise((resolve) => {
    const socket = connect(auth);
    socket.on('connect', () => resolve('connected'));
    socket.on('connect_error', (error) =>
      resolve((error as Error & { data?: { code: string } }).data?.code),
    );
  });

it('pairs, loads the layout, connects and runs a button', async () => {
  const { token } = await pair();

  const layout = await request(url)
    .get('/api/layout')
    .set('Authorization', `Bearer ${token}`)
    .expect(200);
  expect(LayoutSchema.parse(layout.body).pages).toHaveLength(
    DEFAULT_LAYOUT.pages.length,
  );

  const socket = connect({ token, protocolVersion: PROTOCOL_VERSION });
  const hello = await new Promise((resolve) =>
    socket.once(EVENTS.serverHello, resolve),
  );
  expect(ServerHello.parse(hello).revision).toBe(DEFAULT_LAYOUT.revision);

  const ack: unknown = await socket
    .timeout(2000)
    .emitWithAck(EVENTS.buttonPress, {
      requestId: 'request-1',
      buttonId: 'main-10',
    });

  expect(ack).toMatchObject({ ok: true });
  const adapter = app.get<FakePlatformAdapter>(PLATFORM_ADAPTER, {
    strict: false,
  });
  expect(adapter.calls).toEqual([['mediaKey', 'volume_up']]);
});

it('refuses a socket without a valid token or with another protocol', async () => {
  const { token } = await pair();
  const protocolVersion = PROTOCOL_VERSION;

  expect(await refusalOf({})).toBe('UNAUTHORIZED');
  expect(await refusalOf({ token: 'x'.repeat(43), protocolVersion })).toBe(
    'UNAUTHORIZED',
  );
  expect(await refusalOf({ token, protocolVersion: 999 })).toBe(
    'PROTOCOL_MISMATCH',
  );
});

it('refuses the layout without a valid token', async () => {
  const { body } = await request(url).get('/api/layout').expect(401);
  expect(body).toEqual({ code: 'UNAUTHORIZED', message: 'Unknown device' });

  await request(url)
    .get('/api/layout')
    .set('Authorization', `Bearer ${'x'.repeat(43)}`)
    .expect(401);
});

it('answers errors with a stable code', async () => {
  const invalid = await claim({ code: 'short', deviceName: 'A10' }).expect(400);
  expect(invalid.body).toMatchObject({ code: 'VALIDATION_ERROR' });

  const wrong = await claim({ code: 'x'.repeat(22), deviceName: 'A10' });
  expect(wrong.body).toMatchObject({ code: 'PAIRING_INVALID' });

  const missing = await request(url).get('/api/nope').expect(404);
  expect(missing.body).toMatchObject({ code: 'NOT_FOUND' });

  await request(url).get('/api/health').expect(200, { ok: true });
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

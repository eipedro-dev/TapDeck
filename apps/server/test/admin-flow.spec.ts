import {
  ActivityEntrySchema,
  DevicePresence,
  EVENTS,
  type Layout,
  NAMESPACES,
  PairingSessionSchema,
  PROTOCOL_VERSION,
  ServerInfoSchema,
} from '@tapdeck/shared';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { createTempDir } from './temp-database';
import {
  nextEvent,
  outcomeOf,
  PIN,
  startServer,
  type TestServer,
} from './test-server';

// O caminho inteiro da central web.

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

type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';
const call = (
  cookie: string,
  method: Method,
  path: string,
  body?: object,
  headers: Record<string, string> = {},
) =>
  request(server.url)
    [method](`/api${path}`)
    .set({ Cookie: cookie, ...headers })
    .send(body);
const layoutOf = async (cookie: string) =>
  (await call(cookie, 'get', '/layout').expect(200)).body as Layout;
const deviceSocket = (token: string) =>
  server.connect(NAMESPACES.device, {
    auth: { token, protocolVersion: PROTOCOL_VERSION },
  });
const adminSocket = (cookie: string) =>
  server.connect(NAMESPACES.admin, { extraHeaders: { cookie } });

it.each<[Method, string]>([
  ['get', '/layout'],
  ['post', '/pages'],
  ['put', '/pages/reorder'],
  ['patch', '/pages/main'],
  ['delete', '/pages/main'],
  ['post', '/pages/main/buttons'],
  ['patch', '/buttons/main-1'],
  ['post', '/buttons/main-1/move'],
  ['post', '/buttons/main-1/test'],
  ['delete', '/buttons/main-1'],
  ['get', '/library'],
  ['post', '/library'],
  ['patch', '/library/spotify'],
  ['delete', '/library/spotify'],
  ['put', '/library/spotify/favorite'],
  ['get', '/devices'],
  ['patch', '/devices/x'],
  ['delete', '/devices/x'],
  ['post', '/pairing'],
  ['get', '/activity'],
  ['get', '/server-info'],
  ['post', '/auth/pin'],
  ['post', '/auth/logout'],
])('requires a session for %s %s', async (method, path) => {
  await call('', method, path, {}).expect(401);
  await call('tapdeck_session=forged', method, path, {}).expect(401);
  expect(server.adapter.calls).toEqual([]);
});

it('sets the PIN once and opens a protected session', async () => {
  const me = (cookie = '') => call(cookie, 'get', '/auth/me').expect(200);
  expect((await me()).body).toEqual({
    configured: false,
    authenticated: false,
  });

  const setup = await call('', 'post', '/setup/pin', { pin: PIN }).expect(204);
  const [cookie] = setup.headers['set-cookie'] ?? [];
  expect(cookie).toContain('HttpOnly');
  expect(cookie).toContain('SameSite=Strict');
  expect((await me(cookie)).body).toEqual({
    configured: true,
    authenticated: true,
  });

  await call('', 'post', '/setup/pin', { pin: '111111' }).expect(409);
  await call('', 'post', '/auth/login', { pin: '111111' }).expect(401);

  await call(cookie ?? '', 'post', '/auth/logout').expect(204);
  expect((await me(cookie)).body).toMatchObject({ authenticated: false });
});

it('tells how long to wait after too many wrong PINs', async () => {
  await server.signIn();
  const login = (pin: string) => call('', 'post', '/auth/login', { pin });

  for (let attempt = 0; attempt < 5; attempt += 1) {
    await login('000000').expect(401);
  }

  // Nem o PIN certo entra durante o bloqueio.
  const { body } = await login(PIN).expect(429);
  expect(body).toMatchObject({
    code: 'RATE_LIMITED',
    details: { retryAfterSeconds: 30 },
  });
});

it('refuses other sites, even with a valid session', async () => {
  const cookie = await server.signIn();
  const create = (headers: Record<string, string>) =>
    call(cookie, 'post', '/pages', { name: 'X' }, headers);

  await create({ Origin: 'https://evil.example' }).expect(403);
  await create({ Host: 'evil.example' }).expect(403);
  expect((await layoutOf(cookie)).pages).toHaveLength(2);

  const socket = server.connect(NAMESPACES.admin, {
    extraHeaders: { cookie, origin: 'https://evil.example' },
  });
  expect(await outcomeOf(socket)).not.toBe('connected');
});

it('edits the deck and tells the phone right away', async () => {
  const cookie = await server.signIn();
  const { token } = await server.pair();
  const phone = deviceSocket(token);
  await nextEvent(phone, EVENTS.serverHello);

  const changed = nextEvent(phone, EVENTS.layoutChanged);
  await call(cookie, 'patch', '/buttons/main-1', { label: 'Navegar' }).expect(
    200,
  );

  expect(await changed).toEqual({ revision: 2 });
  const { body } = await request(server.url)
    .get('/api/layout')
    .set('Authorization', `Bearer ${token}`);
  expect((body as Layout).pages[0]?.buttons[0]?.label).toBe('Navegar');
});

it('refuses actions outside the catalog', async () => {
  const cookie = await server.signIn();
  const update = (action: object) =>
    call(cookie, 'patch', '/buttons/main-1', { action });

  await update({
    type: 'open_app',
    target: { kind: 'path', value: 'C:\\evil.bat' },
  }).expect(400);
  await update({ type: 'open_url', url: 'javascript:alert(1)' }).expect(400);
  expect((await layoutOf(cookie)).revision).toBe(1);
});

it('runs the routes of pages, buttons and library', async () => {
  const cookie = await server.signIn();
  const button = {
    row: 0,
    col: 0,
    label: 'Daily',
    icon: { kind: 'builtin', key: 'video' },
    color: '#E85002',
    action: { type: 'open_url', url: 'https://meet.google.com' },
  };

  const page = (await call(cookie, 'post', '/pages', { name: 'Jogos' }))
    .body as {
    id: string;
  };
  await call(cookie, 'patch', `/pages/${page.id}`, { name: 'Live' }).expect(
    200,
  );
  await call(cookie, 'put', '/pages/reorder', {
    ids: [page.id, 'media', 'main'],
  }).expect(204);
  const created = (
    await call(cookie, 'post', `/pages/${page.id}/buttons`, button).expect(201)
  ).body as { id: string };
  await call(cookie, 'post', `/buttons/${created.id}/move`, {
    pageId: page.id,
    row: 2,
    col: 3,
  }).expect(200);
  expect((await layoutOf(cookie)).pages[0]).toMatchObject({
    name: 'Live',
    buttons: [{ label: 'Daily', row: 2, col: 3 }],
  });
  await call(cookie, 'post', `/buttons/${created.id}/test`).expect(200);
  expect(server.adapter.calls).toEqual([
    ['openUrl', 'https://meet.google.com'],
  ]);
  await call(cookie, 'delete', `/buttons/${created.id}`).expect(204);
  await call(cookie, 'delete', `/pages/${page.id}`).expect(204);

  const { row: _row, col: _col, label: name, ...rest } = button;
  const custom = { ...rest, name, description: '', category: 'tools' };
  const item = (await call(cookie, 'post', '/library', custom).expect(201))
    .body as { key: string };
  await call(cookie, 'patch', `/library/${item.key}`, {
    name: 'Diária',
  }).expect(200);
  await call(cookie, 'put', `/library/${item.key}/favorite`, {
    favorite: true,
  }).expect(204);
  const { body: library } = await call(cookie, 'get', '/library');
  expect((library as object[]).at(-1)).toMatchObject({
    name: 'Diária',
    custom: true,
    favorite: true,
  });
  await call(cookie, 'delete', `/library/${item.key}`).expect(204);
  await call(cookie, 'delete', '/library/spotify').expect(403);
});

it('pairs from the web, follows the phone and drops it when revoked', async () => {
  const cookie = await server.signIn();
  const session = await call(cookie, 'post', '/pairing').expect(201);
  expect(PairingSessionSchema.parse(session.body).host).toBe('192.168.0.9');

  const web = adminSocket(cookie);
  expect(await outcomeOf(web)).toBe('connected');
  const { deviceId, token } = await server.pair();
  const online = nextEvent(web, EVENTS.devicePresence);
  const phone = deviceSocket(token);
  expect(DevicePresence.parse(await online)).toMatchObject({
    deviceId,
    online: true,
  });

  const activity = nextEvent(web, EVENTS.activityNew);
  phone.emit(EVENTS.buttonPress, {
    requestId: 'request-1',
    buttonId: 'main-10',
  });
  expect(ActivityEntrySchema.parse(await activity)).toMatchObject({
    deviceName: 'A10',
    buttonLabel: 'Volume +',
  });
  const { body: log } = await call(cookie, 'get', '/activity?limit=5');
  expect(log).toMatchObject({
    items: [{ deviceName: 'A10' }],
    nextCursor: null,
  });

  await call(cookie, 'patch', `/devices/${deviceId}`, { name: 'Sala' }).expect(
    200,
  );
  const { body: devices } = await call(cookie, 'get', '/devices');
  expect(devices).toMatchObject([{ name: 'Sala', online: true }]);

  const dropped = nextEvent(phone, 'disconnect');
  await call(cookie, 'delete', `/devices/${deviceId}`).expect(204);
  await dropped;
  expect(await outcomeOf(deviceSocket(token))).toBe('UNAUTHORIZED');
});

it('closes the live channel of a session that ended', async () => {
  const cookie = await server.signIn();
  expect(await outcomeOf(adminSocket(''))).toBe('UNAUTHORIZED');
  const web = adminSocket(cookie);
  expect(await outcomeOf(web)).toBe('connected');

  const dropped = nextEvent(web, 'disconnect');
  const change = await call(cookie, 'post', '/auth/pin', {
    currentPin: PIN,
    newPin: '135791',
  }).expect(204);

  await dropped;
  await call(cookie, 'get', '/layout').expect(401);
  const renewed = change.headers['set-cookie']?.[0]?.split(';')[0] ?? '';
  await call(renewed, 'get', '/layout').expect(200);
});

it('keeps everything after a restart', async () => {
  const cookie = await server.signIn();
  const { token } = await server.pair();
  await call(cookie, 'patch', '/pages/main', { name: 'Casa' }).expect(200);
  await call(cookie, 'put', '/library/spotify/favorite', { favorite: true });

  await server.stop();
  server = await startServer(dataDir);

  const layout = await layoutOf(cookie);
  expect(layout).toMatchObject({ revision: 2, pages: [{ name: 'Casa' }, {}] });
  const { body: library } = await call(cookie, 'get', '/library');
  expect(library).toContainEqual(
    expect.objectContaining({ key: 'spotify', favorite: true }),
  );
  expect(await outcomeOf(deviceSocket(token))).toBe('connected');
});

it('describes the server', async () => {
  const cookie = await server.signIn();
  const { body } = await call(cookie, 'get', '/server-info').expect(200);
  expect(ServerInfoSchema.parse(body)).toMatchObject({
    port: 3737,
    host: '192.168.0.9',
    protocolVersion: PROTOCOL_VERSION,
  });
});

describe('web', () => {
  const start = async () => {
    const webDir = join(dataDir, 'web');
    mkdirSync(join(webDir, 'assets'), { recursive: true });
    writeFileSync(join(webDir, 'index.html'), '<title>Tapdeck</title>');
    writeFileSync(join(webDir, 'assets', 'app.js'), 'export {}');
    await server.stop();
    server = await startServer(dataDir, webDir);
  };
  const page = (path: string) => request(server.url).get(path);

  it('serves the files and opens every screen by its address', async () => {
    await start();

    for (const path of ['/', '/deck', '/dispositivos']) {
      const { text, headers } = await page(path).expect(200);
      expect(text).toContain('Tapdeck');
      expect(headers['content-security-policy']).toContain('frame-ancestors');
    }
    await page('/assets/app.js').expect(200);
  });

  it('keeps missing files and unknown API routes as 404', async () => {
    await start();

    await page('/assets/missing.js').expect(404);
    const { body } = await page('/api/nope').expect(404);
    expect(body).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('answers only the API when the web was not built', async () => {
    await page('/').expect(404);
    await page('/api/health').expect(200);
  });
});

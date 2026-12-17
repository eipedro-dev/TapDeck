import {
  EVENTS,
  type Pc,
  PcLinkCode,
  type PcState,
  type StartedPcLink,
} from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import {
  type Browser,
  listenToAll,
  nextEvent,
  outcomeOf,
  pressed,
  startCloud,
  type TestCloud,
} from './test-cloud';

// O caminho do PC: pedir o código, ser aprovado, copiar o deck, contar o que fez e ser desvinculado.

let cloud: TestCloud;
let ana: Browser;

beforeEach(async () => {
  cloud = await startCloud();
  ana = await cloud.admin();
});
afterEach(() => cloud.stop());

const post = (path: string, body: object) =>
  request(cloud.url).post(`/api${path}`).send(body);
const start = async (name = 'PC da sala') =>
  (await post('/pcs/link', { name }).expect(201)).body as StartedPcLink;
const claim = (secret: string) => post('/pcs/link/claim', { secret });
const as = (token: string, method: 'get' | 'post', path: string) =>
  request(cloud.url)[method](`/api/pc${path}`).auth(token, { type: 'bearer' });
const listPcs = async () =>
  (await ana.agent.get('/api/pcs').expect(200)).body as Pc[];

describe('linking', () => {
  it('needs the approval of a signed-in person', async () => {
    const { code, secret } = await start();
    expect(PcLinkCode.parse(code)).toBe(code);
    expect((await claim(secret)).body).toEqual({ status: 'pending' });
    await post('/pcs/link/approve', { code }).expect(401);

    const found = await ana.agent
      .post('/api/pcs/link/find')
      .send({ code: code.toLowerCase() })
      .expect(200);
    expect(found.body).toMatchObject({ name: 'PC da sala' });
    await ana.agent.post('/api/pcs/link/approve').send({ code }).expect(204);

    const { body } = await claim(secret).expect(200);
    expect(body).toMatchObject({ status: 'linked', accountName: 'Ana' });
    expect(await listPcs()).toMatchObject([
      { name: 'PC da sala', online: false, host: null },
    ]);
    // O token sai uma vez só.
    await claim(secret).expect(410);
  });

  it('gives the PC to only one account', async () => {
    const bia = await cloud.member('Bia');
    const { code } = await start();
    await ana.agent.post('/api/pcs/link/approve').send({ code }).expect(204);

    const { body } = await bia.agent
      .post('/api/pcs/link/approve')
      .send({ code })
      .expect(400);
    expect(body).toMatchObject({ code: 'PAIRING_INVALID' });
  });

  it('expires in ten minutes', async () => {
    const { code, secret } = await start();
    const later = Date.now() + 10 * 60_000 + 1;
    const clock = jest.spyOn(Date, 'now').mockReturnValue(later);
    await claim(secret).expect(410);
    clock.mockRestore();
    await ana.agent.post('/api/pcs/link/approve').send({ code }).expect(400);
  });
});

describe('a linked PC', () => {
  it('copies the deck and the phones, with hashes instead of tokens', async () => {
    const pc = await cloud.linkPc(ana, 'Sala');
    const phone = await cloud.phone(ana);

    const { body } = await as(pc.token, 'get', '/state').expect(200);

    const state = body as PcState;
    expect(state).toMatchObject({
      pcId: pc.pcId,
      pcName: 'Sala',
      accountName: 'Ana',
      layout: { revision: 1 },
      devices: [{ id: phone.device.id, name: 'A10' }],
    });
    expect(JSON.stringify(body)).not.toContain(phone.device.token);
  });

  it('only ever receives the notice that something changed, without data', async () => {
    const { token } = await cloud.linkPc(ana);
    const socket = cloud.connectPc(token);
    expect(await outcomeOf(socket)).toBe('connected');
    const received: unknown[][] = [];
    socket.onAny((...message: unknown[]) => received.push(message));

    const { body } = await ana.agent.get('/api/layout');
    const [page] = (body as PcState['layout']).pages;
    await ana.agent
      .patch(`/api/buttons/${page?.buttons[0]?.id}`)
      .send({ label: 'Novo' })
      .expect(200);
    await ana.agent.post('/api/library').send({}).expect(400);
    const { device } = await cloud.phone(ana);
    await ana.agent.delete(`/api/devices/${device.id}`).expect(204);
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(received.length).toBeGreaterThanOrEqual(3);
    for (const message of received) expect(message).toEqual(['sync:changed']);
  });

  it('shows where it is, to the web and to the phone', async () => {
    const { token, pcId } = await cloud.linkPc(ana);
    const { accessToken } = await cloud.phone(ana);
    const web = await cloud.connectWeb(ana);
    expect(await outcomeOf(web)).toBe('connected');

    const arrived = nextEvent(web, EVENTS.pcPresence);
    const socket = cloud.connectPc(token);
    expect(await arrived).toMatchObject({ pcId, online: true });
    const located = nextEvent(web, EVENTS.pcPresence);
    socket.emit(EVENTS.pcStatus, {
      host: '192.168.0.9',
      port: 3737,
      version: '0.2.0',
    });
    await located;

    const { body } = await request(cloud.url)
      .get('/api/pcs')
      .auth(accessToken, { type: 'bearer' })
      .expect(200);
    expect(body).toMatchObject([
      { id: pcId, online: true, host: '192.168.0.9', port: 3737 },
    ]);
    expect(JSON.stringify(body)).not.toContain(token);

    const left = nextEvent(web, EVENTS.pcPresence);
    socket.disconnect();
    expect(await left).toMatchObject({ pcId, online: false });
  });

  it('marks its phones offline when it leaves', async () => {
    const { token } = await cloud.linkPc(ana);
    const { device } = await cloud.phone(ana);
    const web = await cloud.connectWeb(ana);
    const socket = cloud.connectPc(token);
    await Promise.all([outcomeOf(web), outcomeOf(socket)]);

    const online = nextEvent(web, EVENTS.devicePresence);
    socket.emit(EVENTS.pcDevices, { deviceIds: [device.id] });
    expect(await online).toMatchObject({ deviceId: device.id, online: true });

    const offline = nextEvent(web, EVENTS.devicePresence);
    socket.disconnect();
    expect(await offline).toMatchObject({ deviceId: device.id, online: false });
  });

  it('ignores a broken status', async () => {
    const { token } = await cloud.linkPc(ana);
    const socket = cloud.connectPc(token);
    await outcomeOf(socket);

    for (const status of [null, { host: 'evil.example', port: 1 }, 'x']) {
      socket.emit(EVENTS.pcStatus, status);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(await listPcs()).toMatchObject([{ host: null, port: null }]);
  });

  it('reports presses once, even when it sends them again', async () => {
    const { token } = await cloud.linkPc(ana);
    const { device } = await cloud.phone(ana);
    const web = await cloud.connectWeb(ana);
    await outcomeOf(web);
    const events = listenToAll(web);
    const entries = [pressed(device.id, randomUUID())];
    const send = (body: object) => as(token, 'post', '/activity').send(body);

    await send({ entries }).expect(204);
    await send({
      entries: [...entries, pressed(device.id, randomUUID())],
    }).expect(204);
    await send({ entries: [] }).expect(400);

    const { body } = await ana.agent.get('/api/activity?limit=10').expect(200);
    expect(body).toMatchObject({
      items: [{ deviceName: 'A10', buttonLabel: 'Volume +' }, {}],
      nextCursor: null,
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(events).toEqual(['activity:new', 'activity:new']);
  });

  it('loses access as soon as it is unlinked', async () => {
    const { token, pcId } = await cloud.linkPc(ana);
    const socket = cloud.connectPc(token);
    await outcomeOf(socket);
    await ana.agent
      .patch(`/api/pcs/${pcId}`)
      .send({ name: 'Escritório' })
      .expect(200);

    const dropped = nextEvent(socket, 'disconnect');
    await ana.agent.delete(`/api/pcs/${pcId}`).expect(204);
    await dropped;

    await as(token, 'get', '/state').expect(401);
    expect(await outcomeOf(cloud.connectPc(token))).toBe('UNAUTHORIZED');
    expect(await listPcs()).toEqual([]);
  });

  it('is told to update when it speaks another version', async () => {
    const { token } = await cloud.linkPc(ana);
    expect(await outcomeOf(cloud.connectPc(token, 999))).toBe(
      'PROTOCOL_MISMATCH',
    );
  });
});

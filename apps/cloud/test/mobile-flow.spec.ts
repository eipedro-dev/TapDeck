import {
  type DeviceLogin,
  EVENTS,
  type MobileSession,
  parseLoginQr,
  type PcState,
  type SessionTokens,
} from '@tapdeck/shared';
import request from 'supertest';
import {
  type Browser,
  nextEvent,
  outcomeOf,
  PASSWORD,
  startCloud,
  type TestCloud,
} from './test-cloud';

// O caminho do celular: entrar com o QR ou com a senha, achar o PC, renovar e sair.

let cloud: TestCloud;
let ana: Browser;

beforeEach(async () => {
  cloud = await startCloud();
  ana = await cloud.admin();
});
afterEach(() => cloud.stop());

const post = (path: string, body: object) =>
  request(cloud.url).post(`/api/auth/mobile/${path}`).send(body);
const newCode = async () => {
  const { body } = await ana.agent.post('/api/devices/login-code').expect(201);
  return parseLoginQr((body as DeviceLogin).qrPayload) ?? '';
};
const me = (token: string) =>
  request(cloud.url).get('/api/auth/me').auth(token, { type: 'bearer' });
const authorized = async (token: string) => {
  const { body } = await request(cloud.url)
    .get('/api/pc/state')
    .auth(token, { type: 'bearer' })
    .expect(200);
  return (body as PcState).devices.map(({ name }) => name);
};

it('enters the account with the QR, once', async () => {
  const code = await newCode();
  const { body } = await post('claim', { code, deviceName: 'A10' }).expect(200);
  const session = body as MobileSession;

  expect(session.account.email).toBe('ana@example.com');
  await me(session.accessToken).expect(200);
  const { body: devices } = await ana.agent.get('/api/devices').expect(200);
  expect(devices).toMatchObject([{ id: session.device.id, name: 'A10' }]);
  expect(JSON.stringify(devices)).not.toContain('token');

  const again = await post('claim', { code, deviceName: 'Outro' }).expect(400);
  expect(again.body).toMatchObject({ code: 'PAIRING_INVALID' });
});

it('tells the open web that the phone arrived', async () => {
  const web = await cloud.connectWeb(ana);
  expect(await outcomeOf(web)).toBe('connected');
  const announced = nextEvent(web, EVENTS.syncChanged);

  await post('claim', { code: await newCode(), deviceName: 'A10' }).expect(200);

  await announced;
});

it('refuses an expired QR', async () => {
  const code = await newCode();
  const later = Date.now() + 120_001;
  const clock = jest.spyOn(Date, 'now').mockReturnValue(later);
  await post('claim', { code, deviceName: 'A10' }).expect(400);
  clock.mockRestore();
});

it('refuses a wrong password, and limits the attempts', async () => {
  const login = (password: string) =>
    post('login', { email: 'ana@example.com', password, deviceName: 'A10' });

  for (let attempt = 0; attempt < 5; attempt += 1) {
    await login('errada').expect(401);
  }
  await login(PASSWORD).expect(429);
  expect((await ana.agent.get('/api/devices')).body).toEqual([]);
});

it('limits how many codes one address can try', async () => {
  const codes: number[] = [];
  for (let attempt = 0; attempt < 21; attempt += 1) {
    const guess = { code: 'x'.repeat(22), deviceName: 'A10' };
    codes.push((await post('claim', guess)).status);
  }
  expect(codes.at(-2)).toBe(400);
  expect(codes.at(-1)).toBe(429);
});

it('renews the session, and ends it when an old refresh comes back', async () => {
  const { refreshToken, device } = await cloud.phone(ana);
  const pc = await cloud.linkPc(ana);
  const refresh = (token: string) => post('refresh', { refreshToken: token });

  const renewed = (await refresh(refreshToken).expect(200))
    .body as SessionTokens;
  await me(renewed.accessToken).expect(200);
  await refresh(renewed.refreshToken).expect(200);

  // Passada a tolerância, o refresh antigo só pode ser uma cópia.
  const later = Date.now() + 31_000;
  const clock = jest.spyOn(Date, 'now').mockReturnValue(later);
  await refresh(refreshToken).expect(401);
  clock.mockRestore();

  await me(renewed.accessToken).expect(401);
  expect((await ana.agent.get('/api/devices')).body).toEqual([]);
  expect(device.token).not.toBe('');
  expect(await authorized(pc.token)).toEqual([]);
});

it('leaves the account at logout, and the PC stops accepting it', async () => {
  const pc = await cloud.linkPc(ana);
  const { accessToken } = await cloud.phone(ana, 'A10');
  expect(await authorized(pc.token)).toEqual(['A10']);

  await request(cloud.url)
    .post('/api/auth/logout')
    .auth(accessToken, { type: 'bearer' })
    .expect(204);

  await me(accessToken).expect(401);
  expect(await authorized(pc.token)).toEqual([]);
});

it('is renamed and removed from the web', async () => {
  const pc = await cloud.linkPc(ana);
  const { accessToken, device } = await cloud.phone(ana);

  await ana.agent
    .patch(`/api/devices/${device.id}`)
    .send({ name: 'Sala' })
    .expect(200);
  expect(await authorized(pc.token)).toEqual(['Sala']);

  await ana.agent.delete(`/api/devices/${device.id}`).expect(204);
  await me(accessToken).expect(401);
  expect(await authorized(pc.token)).toEqual([]);
  await ana.agent.delete(`/api/devices/${device.id}`).expect(404);
});

it('leaves every phone when the password changes', async () => {
  const pc = await cloud.linkPc(ana);
  const { accessToken } = await cloud.phone(ana);

  await ana.agent
    .post('/api/auth/password')
    .send({ currentPassword: PASSWORD, newPassword: 'outra frase comprida' })
    .expect(204);

  await me(accessToken).expect(401);
  expect(await authorized(pc.token)).toEqual([]);
});

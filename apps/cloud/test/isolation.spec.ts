import {
  DEFAULT_LAYOUT,
  EVENTS,
  type Layout,
  NAMESPACES,
  type PcState,
} from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import {
  type Browser,
  listenToAll,
  nextEvent,
  ORIGIN,
  outcomeOf,
  pressed,
  startCloud,
  type TestCloud,
} from './test-cloud';

// Ninguém vê nem controla o que é de outra conta. As rotas são lidas da própria aplicação: uma rota
// nova sem decisão aqui faz o teste falhar.

type Method = 'get' | 'post' | 'patch' | 'put' | 'delete';

let cloud: TestCloud;
let ana: Browser;
let bia: Browser;

beforeEach(async () => {
  cloud = await startCloud();
  ana = await cloud.admin();
  bia = await cloud.member('Bia');
});
afterEach(() => cloud.stop());

/** Todas as rotas da API, como `GET /api/pages/:id`. */
function listRoutes(): string[] {
  interface Layer {
    route?: { path: string; methods: Record<string, boolean> };
  }
  const { stack } = (
    cloud.app.getHttpAdapter().getInstance() as { router: { stack: Layer[] } }
  ).router;
  return stack
    .flatMap(({ route }) =>
      route
        ? Object.keys(route.methods).map(
            (method) => `${method.toUpperCase()} ${route.path}`,
          )
        : [],
    )
    .sort();
}

const call = (agent: Browser['agent'], route: string, body: object = {}) => {
  const [method = '', path = ''] = route.split(' ');
  return agent[method.toLowerCase() as Method](path).send(body);
};

const button = {
  row: 0,
  col: 0,
  label: 'Daily',
  icon: { kind: 'builtin', key: 'video' },
  color: '#E85002',
  action: { type: 'open_url', url: 'https://meet.google.com' },
};
const custom = {
  name: 'Daily',
  description: '',
  category: 'tools',
  icon: button.icon,
  color: button.color,
  action: button.action,
};

const PUBLIC = [
  'GET /api/health',
  'POST /api/auth/login',
  'POST /api/auth/mobile/claim',
  'POST /api/auth/mobile/login',
  'POST /api/auth/mobile/refresh',
  'POST /api/auth/password/forgot',
  'POST /api/auth/password/reset',
  'POST /api/auth/refresh',
  'POST /api/auth/signup',
  'POST /api/pcs/link',
  'POST /api/pcs/link/claim',
];
/** Só agem na conta da sessão: não recebem id de nada. */
const OWN_ACCOUNT_ONLY = [
  'GET /api/activity',
  'GET /api/auth/me',
  'GET /api/devices',
  'GET /api/layout',
  'GET /api/library',
  'GET /api/pc/state',
  'GET /api/pcs',
  'POST /api/auth/logout',
  'POST /api/auth/password',
  'POST /api/devices/login-code',
  'POST /api/layout/import',
  'POST /api/library',
  'POST /api/pc/activity',
  'POST /api/pcs/link/approve',
  'POST /api/pcs/link/find',
];
const ADMIN_ONLY = [
  'DELETE /api/invites/:id',
  'GET /api/invites',
  'POST /api/invites',
];

/** Uma conta com de tudo um pouco. */
async function fill(browser: Browser) {
  const { agent } = browser;
  const layout = (await agent.get('/api/layout')).body as Layout;
  const item = (await agent.post('/api/library').send(custom).expect(201))
    .body as { key: string };
  await agent
    .put(`/api/library/${item.key}/favorite`)
    .send({ favorite: true })
    .expect(204);
  const pc = await cloud.linkPc(browser, 'PC da Ana');
  const phone = await cloud.phone(browser, 'Celular da Ana');
  await request(cloud.url)
    .post('/api/pc/activity')
    .auth(pc.token, { type: 'bearer' })
    .send({ entries: [pressed(phone.device.id, randomUUID())] })
    .expect(204);
  const [first] = layout.pages;
  return {
    pages: layout.pages.map(({ id }) => id),
    page: first?.id ?? '',
    button: first?.buttons[0]?.id ?? '',
    item: item.key,
    pc,
    phone,
  };
}

/** Tudo o que a conta enxerga, para provar que nada mudou nem vazou. */
async function snapshot({ agent }: Browser): Promise<string> {
  const paths = ['layout', 'library', 'devices', 'pcs', 'activity', 'auth/me'];
  const bodies: unknown[] = [];
  for (const path of paths) {
    bodies.push((await agent.get(`/api/${path}`).expect(200)).body);
  }
  return JSON.stringify(bodies);
}

it('refuses every route without a session, except a short list', async () => {
  const closed = listRoutes().filter((route) => !PUBLIC.includes(route));
  expect(closed.length).toBeGreaterThan(25);

  for (const route of closed) {
    const path = route.replace(/:\w+/, 'x');
    const anonymous = request.agent(cloud.url).set('Origin', ORIGIN);
    const forged = request
      .agent(cloud.url)
      .set({ Origin: ORIGIN, Cookie: 'tapdeck_access=a.b.c' });
    expect([route, (await call(anonymous, path)).status]).toEqual([route, 401]);
    expect([route, (await call(forged, path)).status]).toEqual([route, 401]);
  }
});

it('answers "not found" for everything that belongs to another account', async () => {
  const hers = await fill(ana);
  const before = await snapshot(ana);
  const revisionOf = (text: string) => /"revision":\d+/.exec(text)?.[0];
  const { page } = {
    page: ((await bia.agent.get('/api/layout')).body as Layout).pages[0],
  };
  const own = { page: page?.id ?? '', button: page?.buttons[0]?.id ?? '' };

  const attempts: Record<string, [id: string, body?: object, status?: number]> =
    {
      'PATCH /api/pages/:id': [hers.page, { name: 'Invadida' }],
      'DELETE /api/pages/:id': [hers.page],
      'POST /api/pages/:id/buttons': [hers.page, button],
      'PATCH /api/buttons/:id': [hers.button, { label: 'Invadido' }],
      'POST /api/buttons/:id/move': [
        hers.button,
        { pageId: own.page, row: 0, col: 0 },
      ],
      'DELETE /api/buttons/:id': [hers.button],
      'PATCH /api/library/:key': [hers.item, { name: 'Invadido' }],
      'DELETE /api/library/:key': [hers.item],
      'PUT /api/library/:key/favorite': [hers.item, { favorite: false }],
      'PATCH /api/devices/:id': [hers.phone.device.id, { name: 'Invadido' }],
      'DELETE /api/devices/:id': [hers.phone.device.id],
      'PATCH /api/pcs/:id': [hers.pc.pcId, { name: 'Invadido' }],
      'DELETE /api/pcs/:id': [hers.pc.pcId],
      // Sem id no endereço, mas com ids no corpo.
      'POST /api/pages': ['', { name: 'Cópia', copyFrom: hers.page }],
      'PUT /api/pages/reorder': ['', { ids: hers.pages }, 400],
    };

  // Nenhuma rota pode ficar sem decisão.
  expect(
    [
      ...PUBLIC,
      ...OWN_ACCOUNT_ONLY,
      ...ADMIN_ONLY,
      ...Object.keys(attempts),
    ].sort(),
  ).toEqual(listRoutes());

  for (const [route, [id, body, status = 404]] of Object.entries(attempts)) {
    const response = await call(bia.agent, route.replace(/:\w+/, id), body);
    expect([route, response.status]).toEqual([route, status]);
  }
  // Um botão dela também não pode ir parar em uma página alheia.
  await bia.agent
    .post(`/api/buttons/${own.button}/move`)
    .send({ pageId: hers.page, row: 0, col: 0 })
    .expect(404);

  const after = await snapshot(ana);
  expect(after).toBe(before);
  expect(revisionOf(after)).toBe(revisionOf(before));
});

it('never lists what belongs to another account', async () => {
  const hers = await fill(ana);
  const seen = await snapshot(bia);

  for (const id of [
    ...hers.pages,
    hers.button,
    hers.item,
    hers.pc.pcId,
    hers.phone.device.id,
    ana.account.id,
    ana.account.email,
  ]) {
    expect(seen).not.toContain(id);
  }
  // E a cópia de cada PC tem só a conta dele.
  const pc = await cloud.linkPc(bia);
  const { body } = await request(cloud.url)
    .get('/api/pc/state')
    .auth(pc.token, { type: 'bearer' })
    .expect(200);
  const state = body as PcState;
  expect(state.accountName).toBe('Bia');
  expect(state.devices).toEqual([]);
  expect(state.layout.pages).toHaveLength(DEFAULT_LAYOUT.pages.length);
  expect(JSON.stringify(state)).not.toContain(hers.phone.device.id);
});

it('keeps a changed token, or one signed elsewhere, out', async () => {
  const cookies = await ana.cookies();
  const [, token = ''] = /tapdeck_access=([^;]+)/.exec(cookies) ?? [];
  const [header, payload = '', signature] = token.split('.');
  const claims = JSON.parse(
    Buffer.from(payload, 'base64url').toString(),
  ) as object;
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const forged = [
    // Troca o dono, mantendo a assinatura.
    [header, encode({ ...claims, sub: bia.account.id }), signature],
    // Diz que não precisa de assinatura.
    [encode({ alg: 'none' }), payload, ''],
  ];

  const me = (value: string) =>
    request(cloud.url).get('/api/auth/me').auth(value, { type: 'bearer' });
  await me(token).expect(200);
  for (const parts of forged) await me(parts.join('.')).expect(401);

  const other = await startCloud({ jwtSecret: 'y'.repeat(40) });
  await request(other.url)
    .get('/api/auth/me')
    .auth(token, { type: 'bearer' })
    .expect(401);
  await other.stop();
});

it('gives each kind of session only what it needs', async () => {
  const { pc, phone } = await fill(ana);
  const as = (token: string, route: string) => {
    const agent = request.agent(cloud.url).auth(token, { type: 'bearer' });
    return call(agent, route);
  };

  // O celular encontra o PC, mas não edita o deck nem convida ninguém.
  await as(phone.accessToken, 'GET /api/pcs').expect(200);
  for (const route of [
    'GET /api/layout',
    'POST /api/pages',
    'GET /api/invites',
    'POST /api/devices/login-code',
    'GET /api/pc/state',
  ]) {
    expect([route, (await as(phone.accessToken, route)).status]).toEqual([
      route,
      401,
    ]);
  }
  // O PC busca a cópia dele e mais nada. O token do celular para o PC não vale na nuvem.
  await as(pc.token, 'GET /api/pc/state').expect(200);
  await as(pc.token, 'GET /api/layout').expect(401);
  await as(pc.token, 'GET /api/pcs').expect(401);
  await as(phone.device.token, 'GET /api/pcs').expect(401);
});

describe('live channels', () => {
  it('tell each account only about itself', async () => {
    const hers = await cloud.linkPc(ana);
    const other = await cloud.linkPc(bia);
    const [anaWeb, biaWeb] = [
      await cloud.connectWeb(ana),
      await cloud.connectWeb(bia),
    ];
    const [anaPc, biaPc] = [
      cloud.connectPc(hers.token),
      cloud.connectPc(other.token),
    ];
    for (const socket of [anaWeb, biaWeb, anaPc, biaPc]) {
      expect(await outcomeOf(socket)).toBe('connected');
    }
    // A chegada do próprio PC ainda pode estar a caminho.
    await new Promise((resolve) => setTimeout(resolve, 100));
    const seenByBia = [listenToAll(biaWeb), listenToAll(biaPc)];

    const told = [
      nextEvent(anaWeb, EVENTS.layoutChanged),
      nextEvent(anaPc, EVENTS.syncChanged),
    ];
    await ana.agent.post('/api/pages').send({ name: 'Nova' }).expect(201);
    await Promise.all(told);
    const phone = await cloud.phone(ana);
    const online = nextEvent(anaWeb, EVENTS.devicePresence);
    anaPc.emit(EVENTS.pcDevices, { deviceIds: [phone.device.id] });
    await online;
    const activity = nextEvent(anaWeb, EVENTS.activityNew);
    await request(cloud.url)
      .post('/api/pc/activity')
      .auth(hers.token, { type: 'bearer' })
      .send({ entries: [pressed(phone.device.id, randomUUID())] });
    await activity;

    expect(seenByBia).toEqual([[], []]);
  });

  it('refuse who has no valid session or token', async () => {
    const { accessToken } = await cloud.phone(ana);
    const web = (cookie: string) =>
      cloud.connect(NAMESPACES.web, {
        extraHeaders: { cookie, origin: ORIGIN },
      });

    expect(await outcomeOf(web(''))).toBe('UNAUTHORIZED');
    expect(await outcomeOf(web('tapdeck_access=a.b.c'))).toBe('UNAUTHORIZED');
    // A sessão do celular não abre o canal da web.
    expect(await outcomeOf(web(`tapdeck_access=${accessToken}`))).toBe(
      'UNAUTHORIZED',
    );
    expect(await outcomeOf(cloud.connectPc('x'.repeat(43)))).toBe(
      'UNAUTHORIZED',
    );
  });

  it('ignore a PC that reports phones of another account', async () => {
    const hers = await fill(ana);
    const other = await cloud.linkPc(bia);
    const socket = cloud.connectPc(other.token);
    expect(await outcomeOf(socket)).toBe('connected');

    socket.emit(EVENTS.pcDevices, { deviceIds: [hers.phone.device.id] });
    await request(cloud.url)
      .post('/api/pc/activity')
      .auth(other.token, { type: 'bearer' })
      .send({ entries: [pressed(hers.phone.device.id, randomUUID())] })
      .expect(204);
    await new Promise((resolve) => setTimeout(resolve, 100));

    const { body: devices } = await ana.agent.get('/api/devices');
    expect(devices).toMatchObject([{ online: false, lastSeenAt: null }]);
    // A atividade fica na conta do PC, sem o nome do celular que não é dela.
    const { body: log } = await bia.agent.get('/api/activity');
    expect(log).toMatchObject({ items: [{ deviceName: null }] });
  });
});

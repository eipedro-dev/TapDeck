import { type Account, NAMESPACES, readCloudLink } from '@tapdeck/shared';
import request from 'supertest';
import {
  cookiesOf,
  nextEvent,
  ORIGIN,
  outcomeOf,
  PASSWORD,
  SETUP_INVITE,
  startCloud,
  type TestCloud,
} from './test-cloud';

// Cadastro, login, renovação, saída e recuperação, pelo navegador.

let cloud: TestCloud;

beforeEach(async () => {
  cloud = await startCloud();
});
afterEach(() => cloud.stop());

const person = { name: 'Caio', email: 'caio@example.com', password: PASSWORD };
const signup = (body: object) =>
  cloud.openBrowser().post('/api/auth/signup').send(body);
const login = (email: string, password: string, ip = '10.0.0.1') =>
  cloud
    .openBrowser()
    .post('/api/auth/login')
    .set('X-Forwarded-For', ip)
    .send({ email, password });
const newInvite = async () => {
  const { agent } = await cloud.admin();
  const { body } = await agent.post('/api/invites').expect(201);
  const { id, url } = body as { id: string; url: string };
  return { id, code: readCloudLink('invite', url.split('#')[1] ?? '') };
};

describe('signup', () => {
  it('makes the first account the administrator, with a deck of its own', async () => {
    const { agent, account } = await cloud.admin();

    expect(account).toMatchObject({ email: 'ana@example.com', role: 'admin' });
    const { body } = await agent.get('/api/layout').expect(200);
    expect(body).toMatchObject({
      revision: 1,
      pages: [{ name: 'Principal' }, { name: 'Mídia' }],
    });
  });

  it('only opens with an invite, which works once', async () => {
    const { code } = await newInvite();

    const { body } = await signup({ ...person, invite: code }).expect(201);
    expect(body).toMatchObject({ name: 'Caio', role: 'member' });
    expect(JSON.stringify(body)).not.toContain('argon2');

    await signup({ ...person, email: 'x@example.com', invite: code }).expect(
      400,
    );
    // O código da configuração só vale para a primeira conta.
    await signup({ ...person, invite: SETUP_INVITE }).expect(400);
  });

  it('gives the invite to only one of two signups at the same time', async () => {
    const { code: invite } = await newInvite();

    const results = await Promise.all([
      signup({ ...person, invite }),
      signup({ ...person, email: 'davi@example.com', invite }),
    ]);

    expect(new Set(results.map(({ status }) => status))).toEqual(
      new Set([201, 400]),
    );
  });

  it('gives the same answer for a bad invite and for a taken e-mail', async () => {
    const { code } = await newInvite();
    const taken = await signup({
      ...person,
      email: 'ANA@example.com',
      invite: code,
    });
    const badInvite = await signup({ ...person, invite: 'x'.repeat(22) });

    expect(taken.status).toBe(400);
    expect(taken.body).toEqual(badInvite.body);
    expect(taken.body).toMatchObject({ code: 'SIGNUP_REFUSED' });
  });

  it('refuses a cancelled or expired invite', async () => {
    const { agent } = await cloud.admin();
    const cancelled = await newInvite();
    await agent.delete(`/api/invites/${cancelled.id}`).expect(204);
    await signup({ ...person, invite: cancelled.code }).expect(400);

    const { code } = await newInvite();
    const later = Date.now() + 7 * 24 * 60 * 60_000 + 1;
    const clock = jest.spyOn(Date, 'now').mockReturnValue(later);
    await signup({ ...person, invite: code }).expect(400);
    clock.mockRestore();
  });

  it('only lets the administrator invite', async () => {
    const { agent } = await cloud.member('Bia');

    await agent.get('/api/invites').expect(403);
    await agent.post('/api/invites').expect(403);

    const admin = await cloud.admin();
    const { body } = await admin.agent.get('/api/invites').expect(200);
    expect(body).toMatchObject([{ usedBy: 'Bia' }]);
    expect(JSON.stringify(body)).not.toContain('convite');
  });
});

describe('login', () => {
  beforeEach(() => cloud.admin());

  it('opens the session in cookies that no script can read', async () => {
    const { headers, body } = await login('Ana@Example.com ', PASSWORD);

    expect((body as Account).name).toBe('Ana');
    const cookies = headers['set-cookie'] as unknown as string[];
    expect(cookies).toHaveLength(2);
    for (const cookie of cookies) {
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Strict');
    }
    expect(JSON.stringify(body)).not.toMatch(/token/i);
  });

  it('gives the same answer for a wrong password and an unknown e-mail', async () => {
    const wrong = await login('ana@example.com', 'senha errada');
    const unknown = await login('ninguem@example.com', PASSWORD);

    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it('makes who insists wait, without locking the owner out', async () => {
    const attacker = '203.0.113.9';
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await login('ana@example.com', 'errada', attacker)).status).toBe(
        401,
      );
    }

    // Nem a senha certa entra deste endereço durante a espera.
    const { status, body } = await login('ana@example.com', PASSWORD, attacker);
    expect(status).toBe(429);
    expect(body).toMatchObject({
      code: 'RATE_LIMITED',
      details: { retryAfterSeconds: 30 },
    });
    expect((await login('ana@example.com', PASSWORD)).status).toBe(200);
  });

  it('limits one address trying many accounts', async () => {
    const codes: number[] = [];
    for (let index = 0; index < 31; index += 1) {
      codes.push((await login(`p${index}@example.com`, 'x')).status);
    }
    expect(codes.at(-2)).toBe(401);
    expect(codes.at(-1)).toBe(429);
  });
});

describe('session', () => {
  it('renews with the refresh cookie and ends at logout', async () => {
    const browser = await cloud.admin();
    const { agent } = browser;
    const before = await browser.cookies();
    const live = await cloud.connectWeb(browser);
    expect(await outcomeOf(live)).toBe('connected');

    const renewed = await agent.post('/api/auth/refresh').expect(204);
    expect(cookiesOf(renewed.headers)).not.toBe(before);
    await agent.get('/api/auth/me').expect(200);

    const dropped = nextEvent(live, 'disconnect');
    await agent.post('/api/auth/logout').expect(204);
    await dropped;
    await agent.get('/api/auth/me').expect(401);
    // O acesso antigo ainda não venceu, mas já não vale.
    await request(cloud.url)
      .get('/api/auth/me')
      .set('Cookie', before)
      .expect(401);
    await agent.post('/api/auth/refresh').expect(401);
  });

  it('asks for the current password and closes the other sessions', async () => {
    const { agent } = await cloud.admin();
    const other = cloud.openBrowser();
    await other
      .post('/api/auth/login')
      .send({ email: 'ana@example.com', password: PASSWORD })
      .expect(200);
    const change = (currentPassword: string) =>
      agent
        .post('/api/auth/password')
        .send({ currentPassword, newPassword: 'outra frase comprida' });

    await change('errada').expect(403);
    await other.get('/api/auth/me').expect(200);
    await change(PASSWORD).expect(204);

    await agent.get('/api/auth/me').expect(200);
    await other.get('/api/auth/me').expect(401);
    expect((await login('ana@example.com', PASSWORD)).status).toBe(401);
  });
});

describe('password reset', () => {
  const forgot = (email: string, ip = '10.0.0.1') =>
    cloud
      .openBrowser()
      .post('/api/auth/password/forgot')
      .set('X-Forwarded-For', ip)
      .send({ email });
  const reset = (token: string | null, password = 'uma senha bem nova') =>
    cloud
      .openBrowser()
      .post('/api/auth/password/reset')
      .send({ token, password });
  const mailed = async (count: number) => {
    while (cloud.mails.length < count) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    const link = /\S+#\S+/.exec(cloud.mails.at(-1)?.text ?? '')?.[0] ?? '';
    expect(link).toContain(`${ORIGIN}/nova-senha#`);
    return readCloudLink('passwordReset', link.split('#')[1] ?? '');
  };

  it('sends a link that works once and closes every session', async () => {
    const { agent } = await cloud.admin();
    await forgot('ana@example.com').expect(204);
    const token = await mailed(1);
    expect(cloud.mails[0]?.to).toBe('ana@example.com');

    await reset(token).expect(204);

    await agent.get('/api/auth/me').expect(401);
    expect((await login('ana@example.com', PASSWORD)).status).toBe(401);
    expect((await login('ana@example.com', 'uma senha bem nova')).status).toBe(
      200,
    );
    const { body } = await reset(token).expect(400);
    expect(body).toMatchObject({ code: 'RESET_LINK_INVALID' });
  });

  it('answers the same for an unknown e-mail, and sends nothing', async () => {
    await cloud.admin();
    const unknown = await forgot('ninguem@example.com').expect(204);
    const known = await forgot('ana@example.com').expect(204);
    await mailed(1);

    expect(unknown.body).toEqual(known.body);
    expect(cloud.mails.map(({ to }) => to)).toEqual(['ana@example.com']);
  });

  it('only accepts the newest link, for one hour', async () => {
    await cloud.admin();
    await forgot('ana@example.com');
    const first = await mailed(1);
    await forgot('ana@example.com');
    const second = await mailed(2);

    await reset(first).expect(400);
    const later = Date.now() + 60 * 60_000 + 1;
    const clock = jest.spyOn(Date, 'now').mockReturnValue(later);
    await reset(second).expect(400);
    clock.mockRestore();
  });

  it('does not let anyone flood a mailbox', async () => {
    await cloud.admin();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await forgot('ana@example.com', `10.0.0.${attempt}`).expect(204);
    }
    await mailed(3);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(cloud.mails).toHaveLength(3);
  });
});

describe('other sites', () => {
  it('are refused even with the cookies of the person', async () => {
    const browser = await cloud.admin();
    const cookies = await browser.cookies();
    const create = (headers: Record<string, string>) =>
      request(cloud.url)
        .post('/api/pages')
        .set({ Cookie: cookies, ...headers })
        .send({ name: 'X' });

    await create({ Origin: 'https://evil.example' }).expect(403);
    // Todo navegador diz de onde veio: sem a origem, não é a web.
    await create({}).expect(403);
    await create({ Origin: ORIGIN }).expect(201);

    const socket = cloud.connect(NAMESPACES.web, {
      extraHeaders: { cookie: cookies, origin: 'https://evil.example' },
    });
    expect(await outcomeOf(socket)).not.toBe('connected');
  });

  it('never receive a CORS permission', async () => {
    const { headers } = await request(cloud.url)
      .options('/api/layout')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'GET');
    expect(headers['access-control-allow-origin']).toBeUndefined();
  });
});

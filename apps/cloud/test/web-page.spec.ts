import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { startCloud, type TestCloud } from './test-cloud';

let webDir: string;
let cloud: TestCloud;

beforeAll(async () => {
  webDir = mkdtempSync(join(tmpdir(), 'tapdeck-web-'));
  writeFileSync(join(webDir, 'index.html'), '<title>Tapdeck</title>');
  writeFileSync(join(webDir, 'app.js'), 'let app;');
  cloud = await startCloud({ webDir, origin: 'https://tapdeck.test' });
});
afterAll(async () => {
  await cloud.stop();
  rmSync(webDir, { recursive: true });
});

it.each(['/', '/deck', '/vincular'])('opens the web at %s', async (path) => {
  const { text } = await request(cloud.url).get(path).expect(200);
  expect(text).toContain('<title>Tapdeck</title>');
});

it('serves its files and does not invent the missing ones', async () => {
  await request(cloud.url).get('/app.js').expect(200, 'let app;');
  await request(cloud.url).get('/missing.js').expect(404);
  await request(cloud.url).get('/api/missing').expect(404);
});

it('protects the page with the security headers', async () => {
  const { headers } = await request(cloud.url).get('/deck');

  expect(headers).toMatchObject({
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'strict-transport-security': 'max-age=31536000; includeSubDomains',
  });
  const csp = headers['content-security-policy'];
  expect(csp).toContain("script-src 'self';");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("connect-src 'self' wss://tapdeck.test;");
  expect(headers).not.toHaveProperty('x-powered-by');
});

it('never lets the browser keep an answer of the API', async () => {
  const { headers, body } = await request(cloud.url).get('/api/health');

  expect(headers['cache-control']).toBe('no-store');
  expect(body).toMatchObject({ ok: true });
});

// Os limites por IP dependem disto: quem inventa o cabeçalho não pode virar outra pessoa.
it('reads the address written by the hosting, not the one the caller made up', async () => {
  const { body } = await request(cloud.url)
    .get('/api/health')
    .set('X-Forwarded-For', '203.0.113.1, 198.51.100.7');

  expect(body).toEqual({ ok: true, ip: '198.51.100.7' });
});

it('sends the session cookies only over HTTPS and out of reach of scripts', async () => {
  const agent = request(cloud.url);
  const { headers } = await agent
    .post('/api/auth/signup')
    .set('Origin', 'https://tapdeck.test')
    .send({
      invite: 'setup-invite-for-tests',
      name: 'Ana',
      email: 'ana@example.com',
      password: 'uma frase bem comprida',
    })
    .expect(201);

  const cookies = headers['set-cookie'] as unknown as string[];
  expect(cookies).toHaveLength(2);
  for (const cookie of cookies) {
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Strict');
  }
});

import { join } from 'node:path';
import { loadConfig } from './config';

const PRODUCTION = {
  NODE_ENV: 'production',
  PORT: '10000',
  TAPDECK_CLOUD_ORIGIN: 'https://tapdeck.example/',
  TAPDECK_CLOUD_DATABASE_URL: 'libsql://tapdeck.example',
  TAPDECK_CLOUD_DATABASE_TOKEN: 'database-token',
  TAPDECK_CLOUD_JWT_SECRET: 'x'.repeat(32),
  TAPDECK_CLOUD_SETUP_INVITE: 'the-first-account-code',
  TAPDECK_CLOUD_MAIL_URL: 'https://script.example/exec',
  TAPDECK_CLOUD_MAIL_SECRET: 'y'.repeat(16),
  TAPDECK_CLOUD_PROXY_HOPS: '2',
};

it('reads every setting of production', () => {
  expect(loadConfig(PRODUCTION)).toEqual({
    production: true,
    port: 10000,
    origin: 'https://tapdeck.example',
    database: { url: 'libsql://tapdeck.example', authToken: 'database-token' },
    jwtSecret: 'x'.repeat(32),
    setupInvite: 'the-first-account-code',
    mail: { url: 'https://script.example/exec', secret: 'y'.repeat(16) },
    proxyHops: 2,
    webDir: join(__dirname, '../../../web/dist'),
  });
});

it.each([
  'TAPDECK_CLOUD_ORIGIN',
  'TAPDECK_CLOUD_DATABASE_URL',
  'TAPDECK_CLOUD_JWT_SECRET',
  'TAPDECK_CLOUD_SETUP_INVITE',
  'TAPDECK_CLOUD_MAIL_URL',
  'TAPDECK_CLOUD_MAIL_SECRET',
])('does not start in production without %s', (name) => {
  expect(() => loadConfig({ ...PRODUCTION, [name]: undefined })).toThrow(name);
});

it('uses the address given by Render when no other is set', () => {
  const env = {
    ...PRODUCTION,
    TAPDECK_CLOUD_ORIGIN: undefined,
    RENDER_EXTERNAL_URL: 'https://tapdeck.onrender.example',
  };

  expect(loadConfig(env).origin).toBe('https://tapdeck.onrender.example');
});

it('requires HTTPS in production', () => {
  expect(() =>
    loadConfig({
      ...PRODUCTION,
      TAPDECK_CLOUD_ORIGIN: 'http://tapdeck.example',
    }),
  ).toThrow('https://');
});

it('starts with no settings during development, with new secrets each time', () => {
  const [first, second] = [loadConfig({}), loadConfig({})];

  expect(first).toMatchObject({
    production: false,
    port: 3800,
    origin: 'http://localhost:3800',
    mail: undefined,
    proxyHops: 0,
  });
  expect(first.database.url).toMatch(/^file:.*\/data\/cloud\.db$/);
  expect(first.jwtSecret).not.toBe(second.jwtSecret);
  expect(first.setupInvite).not.toBe(second.setupInvite);
});

it('names a wrong setting without showing its value', () => {
  const load = () =>
    loadConfig({ ...PRODUCTION, TAPDECK_CLOUD_JWT_SECRET: 'short-secret' });

  expect(load).toThrow('TAPDECK_CLOUD_JWT_SECRET');
  expect(load).not.toThrow('short-secret');
});

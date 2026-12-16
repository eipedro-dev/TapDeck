import { SignJWT, UnsecuredJWT } from 'jose';
import type { SessionInfo } from '../common/access';
import type { AppConfig } from '../config/config';
import { ACCESS_TTL_MS, AccessTokens } from './access-token';

const SECRET = 'a-secret-used-only-in-the-tests!!';
const SESSION: SessionInfo = { userId: 'ana', sessionId: 's1', kind: 'web' };

const tokensOf = (jwtSecret: string) =>
  new AccessTokens({ jwtSecret } as AppConfig);
const tokens = tokensOf(SECRET);

afterEach(() => jest.restoreAllMocks());

it('says whose session it is, and nothing else', async () => {
  const token = await tokens.sign(SESSION);
  const [, payload = ''] = token.split('.');
  const claims = JSON.parse(
    Buffer.from(payload, 'base64url').toString(),
  ) as object;

  expect(await tokens.read(token)).toEqual(SESSION);
  expect(Object.keys(claims).sort()).toEqual([
    'exp',
    'iat',
    'iss',
    'kind',
    'sid',
    'sub',
  ]);
});

it('expires after ten minutes', async () => {
  const token = await tokens.sign(SESSION);
  const now = Date.now();
  const clock = jest.spyOn(Date, 'now');

  clock.mockReturnValue(now + ACCESS_TTL_MS - 2000);
  expect(await tokens.read(token)).toEqual(SESSION);
  clock.mockReturnValue(now + ACCESS_TTL_MS + 1000);
  expect(await tokens.read(token)).toBeUndefined();
});

it('refuses a token changed or signed by someone else', async () => {
  const token = await tokens.sign(SESSION);
  const [header, , signature] = token.split('.');
  const other = await tokens.sign({ ...SESSION, userId: 'bia' });
  const [, otherPayload] = other.split('.');

  expect(
    await tokens.read([header, otherPayload, signature].join('.')),
  ).toBeUndefined();
  expect(
    await tokensOf('another-secret-also-for-the-tests').read(token),
  ).toBeUndefined();
  expect(await tokens.read('')).toBeUndefined();
});

it('refuses other algorithms, other issuers and tokens that never expire', async () => {
  const claims = { sid: 's1', kind: 'web', sub: 'ana' };
  const key = new TextEncoder().encode(SECRET.repeat(2));
  const strong = tokensOf(SECRET.repeat(2));
  const signed = (algorithm: string, issuer: string) =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: algorithm })
      .setIssuer(issuer);

  const unsigned = new UnsecuredJWT(claims)
    .setIssuer('tapdeck-cloud')
    .setExpirationTime('1h')
    .encode();
  const refused = [
    unsigned,
    await signed('HS512', 'tapdeck-cloud').setExpirationTime('1h').sign(key),
    await signed('HS256', 'other').setExpirationTime('1h').sign(key),
    await signed('HS256', 'tapdeck-cloud').sign(key),
  ];

  for (const token of refused) {
    expect(await strong.read(token)).toBeUndefined();
  }
});

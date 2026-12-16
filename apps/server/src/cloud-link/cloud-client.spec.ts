import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { PC_TOKEN, STATE } from '../../test/fake-cloud';
import { testConfig } from '../../test/temp-database';
import { CloudClient, cloudErrorCode } from './cloud-client';

let server: Server | undefined;
afterEach(() => void server?.close());

const clientFor = async (listener: RequestListener) => {
  const started = createServer(listener);
  server = started;
  await new Promise<void>((resolve) => started.listen(0, '127.0.0.1', resolve));
  const { port } = started.address() as AddressInfo;
  return new CloudClient(
    testConfig({ cloudOrigin: `http://127.0.0.1:${port}` }),
  );
};
const codeOf = (request: Promise<unknown>) =>
  request.then(() => 'ok', cloudErrorCode);

it('identifies the PC with its token', async () => {
  const seen: unknown[] = [];
  const client = await clientFor(({ headers, url, method }, res) => {
    seen.push([method, url, headers.authorization]);
    res.end(JSON.stringify(STATE));
  });

  expect(await client.getState(PC_TOKEN)).toEqual(STATE);
  expect(seen).toEqual([['GET', '/api/pc/state', `Bearer ${PC_TOKEN}`]]);
});

it.each([
  ['a known error', 401, { code: 'UNAUTHORIZED', message: '' }, 'UNAUTHORIZED'],
  // Um 401 de outra coisa no caminho não pode apagar a cópia do PC.
  ['an error from something else', 401, { error: 'proxy' }, 'OFFLINE'],
  ['an answer outside the contract', 200, { pcId: 1 }, 'UNKNOWN_ANSWER'],
])('tells %s apart', async (_, status, body, code) => {
  const client = await clientFor((_req, res) => {
    res.writeHead(status).end(JSON.stringify(body));
  });
  expect(await codeOf(client.getState(PC_TOKEN))).toBe(code);
});

it('treats a page in place of the API as no connection', async () => {
  const client = await clientFor((_req, res) => res.end('<html>'));
  expect(await codeOf(client.getState(PC_TOKEN))).toBe('OFFLINE');
});

it('never follows the cloud to another address with the token', async () => {
  const paths: (string | undefined)[] = [];
  const client = await clientFor(({ url }, res) => {
    paths.push(url);
    res.writeHead(302, { Location: '/elsewhere' }).end();
  });
  expect(await codeOf(client.getState(PC_TOKEN))).toBe('OFFLINE');
  expect(paths).toEqual(['/api/pc/state']);
});

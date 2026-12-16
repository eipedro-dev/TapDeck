import { buildLoginQr } from '@tapdeck/shared';
import * as SecureStore from 'expo-secure-store';
import { createCloudClient } from '../src/core/cloud-client';
import { makePc } from './support';

jest.mock('expo-secure-store', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  deleteItemAsync: jest.fn(async () => {}),
}));

const URL = 'https://tapdeck.example';
const ACCOUNT = { name: 'Ana', email: 'ana@example.com' };
const DEVICE_TOKEN = 'd'.repeat(43);
const CODE = 'c'.repeat(22);
const SAVED = { account: ACCOUNT, refreshToken: 'refresh-token-0000', deviceToken: DEVICE_TOKEN };

type Reply = { status?: number; body?: unknown };
/** Respostas por rota, na ordem. A última continua valendo. */
let replies: Record<string, Reply[]>;
const fetchMock = jest.fn(async (url: string, _init?: RequestInit) => {
  const queue = replies[url.replace(`${URL}/api`, '')];
  const reply = queue && queue.length > 1 ? queue.shift() : queue?.[0];
  if (!reply) throw new TypeError('Network request failed');
  const { status = 200, body = null } = reply;
  return { ok: status < 400, status, json: async () => body };
});

const tokens = (n: number) => ({
  accessToken: `access-token-000${n}`,
  refreshToken: `refresh-token-000${n}`,
});
const mobileSession = {
  ...tokens(1),
  account: { id: 'u1', role: 'member', ...ACCOUNT },
  device: { id: 'd1', token: DEVICE_TOKEN },
};
const refused = { status: 401, body: { code: 'UNAUTHORIZED', message: 'Session ended' } };

const callsTo = (path: string) =>
  fetchMock.mock.calls.filter(([url]) => url === `${URL}/api${path}`).map(([, init]) => init!);
const bodyOf = (init: RequestInit) => JSON.parse(init.body as string);
const savedValue = () => JSON.parse(jest.mocked(SecureStore.setItem).mock.lastCall![1]);

const onSessionEnded = jest.fn();
const open = (saved: object | null = SAVED) => {
  jest.mocked(SecureStore.getItem).mockReturnValue(saved && JSON.stringify(saved));
  return createCloudClient(URL, onSessionEnded);
};

beforeEach(() => {
  jest.clearAllMocks();
  globalThis.fetch = fetchMock as never;
  replies = { '/health': [{ body: { status: 'ok' } }] };
});

describe('entering', () => {
  it('wakes the cloud, sends the code of the QR and keeps the session in the vault', async () => {
    const client = open(null);
    replies['/auth/mobile/claim'] = [{ body: mobileSession }];

    await client.loginWithQr(buildLoginQr(CODE));

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${URL}/api/health`);
    expect(bodyOf(callsTo('/auth/mobile/claim')[0]!)).toEqual({
      code: CODE,
      deviceName: expect.any(String),
    });
    expect(client.getSession()?.account).toEqual(ACCOUNT);
    expect(savedValue()).toEqual({ ...SAVED, refreshToken: tokens(1).refreshToken });
  });

  it('never goes where a QR says: only the code matters', async () => {
    const client = open(null);

    await expect(
      client.loginWithQr(`https://evil.example/login?code=${CODE}`),
    ).rejects.toMatchObject({ code: 'PAIRING_INVALID' });
    await expect(
      client.loginWithQr(`tapdeck://login?code=${CODE}&host=evil.example`),
    ).rejects.toMatchObject({ code: 'PAIRING_INVALID' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a wrong password without keeping anything', async () => {
    const client = open(null);
    replies['/auth/mobile/login'] = [refused];
    const input = { email: 'ana@example.com', password: 'errada' };

    await expect(client.login(input)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });

    expect(client.getSession()).toBeNull();
    expect(SecureStore.setItem).not.toHaveBeenCalled();
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it.each([
    ['nobody answers', undefined],
    ['the hosting answers for it', [{ status: 502, body: '<html>' }]],
  ])('calls the cloud unreachable when %s', async (_, reply) => {
    const client = open(null);
    if (reply) replies['/auth/mobile/claim'] = reply;

    await expect(client.loginWithQr(buildLoginQr(CODE))).rejects.toMatchObject({
      code: 'UNREACHABLE',
    });
  });

  it('asks to enter again when the vault cannot be read', () => {
    jest.mocked(SecureStore.getItem).mockReturnValue('{ broken');
    expect(createCloudClient(URL, onSessionEnded).getSession()).toBeNull();
  });
});

describe('session', () => {
  it('renews once for requests made together, and keeps the new refresh', async () => {
    const client = open();
    replies['/auth/mobile/refresh'] = [{ body: tokens(2) }];
    replies['/pcs'] = [{ body: [makePc()] }];

    const [pcs] = await Promise.all([client.listPcs(), client.listPcs()]);

    expect(pcs).toEqual([makePc()]);
    expect(callsTo('/auth/mobile/refresh')).toHaveLength(1);
    expect(callsTo('/pcs')[0]?.headers).toEqual({
      Authorization: `Bearer ${tokens(2).accessToken}`,
    });
    expect(savedValue()).toEqual({ ...SAVED, refreshToken: tokens(2).refreshToken });
    expect(client.getSession()?.account).toEqual(ACCOUNT);
  });

  it('renews again when the short access expires', async () => {
    const client = open();
    replies['/auth/mobile/refresh'] = [{ body: tokens(2) }, { body: tokens(3) }];
    replies['/pcs'] = [{ body: [] }, refused, { body: [makePc()] }];

    await client.listPcs();
    expect(await client.listPcs()).toHaveLength(1);

    const sent = callsTo('/auth/mobile/refresh').map((init) => bodyOf(init).refreshToken);
    expect(sent).toEqual([SAVED.refreshToken, tokens(2).refreshToken]);
  });

  it('asks again at once when the answer to a renewal is lost', async () => {
    const client = open();
    replies['/auth/mobile/refresh'] = [{ status: 502 }, { body: tokens(2) }];
    replies['/pcs'] = [{ body: [] }];

    expect(await client.listPcs()).toEqual([]);

    expect(callsTo('/auth/mobile/refresh')).toHaveLength(2);
  });

  it('leaves the account when the cloud refuses the session', async () => {
    const client = open();
    replies['/auth/mobile/refresh'] = [refused];

    await expect(client.listPcs()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });

    expect(client.getSession()).toBeNull();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('tapdeck.session');
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('keeps the session while there is no internet', async () => {
    const client = open();
    replies = {};

    await expect(client.listPcs()).rejects.toMatchObject({ code: 'UNREACHABLE' });

    expect(client.getSession()).not.toBeNull();
    expect(onSessionEnded).not.toHaveBeenCalled();
  });
});

describe('logout', () => {
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('forgets at once and tells the cloud', async () => {
    const client = open();
    replies['/auth/mobile/refresh'] = [{ body: tokens(2) }];
    replies['/auth/logout'] = [{ status: 204 }];

    client.logout();
    expect(client.getSession()).toBeNull();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('tapdeck.session');
    await flush();

    const [request] = callsTo('/auth/logout');
    expect(request).toMatchObject({
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens(2).accessToken}` },
    });
    // A sessão que acabou não volta para o cofre.
    expect(SecureStore.setItem).not.toHaveBeenCalled();
  });

  it('does not bring the session back when a renewal was on the way', async () => {
    const client = open();
    replies['/auth/mobile/refresh'] = [{ body: tokens(2) }];
    const pending = client.listPcs();

    client.logout();

    await expect(pending).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(client.getSession()).toBeNull();
    expect(SecureStore.setItem).not.toHaveBeenCalled();
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it('leaves even without internet', async () => {
    const client = open();
    replies = {};

    client.logout();
    await flush();

    expect(client.getSession()).toBeNull();
  });
});

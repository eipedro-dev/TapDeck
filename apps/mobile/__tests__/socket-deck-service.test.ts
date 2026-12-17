import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_LAYOUT, PROTOCOL_VERSION, type Pc } from '@tapdeck/shared';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';
import { io } from 'socket.io-client';
import { CloudError, createCloudClient } from '../src/core/cloud-client';
import type { ConnectionStatus } from '../src/core/deck-service';
import { createSocketDeckService } from '../src/core/socket-deck-service';
import { makePc } from './support';

jest.mock('socket.io-client', () => ({ io: jest.fn() }));
jest.mock('expo-secure-store', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  deleteItemAsync: jest.fn(async () => {}),
}));
// A conta e a sessão têm os próprios testes, em `cloud-client.test.ts`.
jest.mock('../src/core/cloud-client', () => ({
  ...jest.requireActual('../src/core/cloud-client'),
  createCloudClient: jest.fn(),
}));

const TOKEN = 't'.repeat(43);
const SESSION = {
  account: { name: 'Ana', email: 'ana@example.com' },
  refreshToken: 'r'.repeat(43),
  deviceToken: TOKEN,
};
const SAVED_PC = { id: 'pc-1', name: 'PC-TESTE', host: '192.168.0.9', port: 3737 };

/** Socket controlado pelo teste: `fire` simula o que viria da rede. */
function makeSocket() {
  const handlers = new Map<string, (data?: unknown) => void>();
  return {
    active: true,
    on: jest.fn((event: string, handler: (data?: unknown) => void) => handlers.set(event, handler)),
    removeAllListeners: jest.fn(() => handlers.clear()),
    connect: jest.fn(),
    disconnect: jest.fn(function (this: { active: boolean }) {
      this.active = false;
      handlers.get('disconnect')?.('io client disconnect');
    }),
    timeout: jest.fn().mockReturnThis(),
    emitWithAck: jest.fn(async () => ({ ok: true, durationMs: 3 })),
    fire(event: string, data?: unknown) {
      handlers.get(event)?.(data);
    },
    /** O PC recusou: o Socket.IO não tenta de novo sozinho. */
    refuse(code: string) {
      this.active = false;
      this.fire('connect_error', Object.assign(new Error(code), { data: { code } }));
    },
  };
}

const hello = (over: object = {}) => ({
  pcId: 'pc-1',
  serverName: 'PC-TESTE',
  protocolVersion: PROTOCOL_VERSION,
  revision: DEFAULT_LAYOUT.revision,
  ...over,
});

let sockets: ReturnType<typeof makeSocket>[];
let session: typeof SESSION | null;
/** O que a nuvem responde em "quais são os meus PCs". */
let askPcs: jest.Mock<Promise<Pc[]>, []>;
let endSession: () => void;
const cloudLogout = jest.fn(() => void (session = null));
const fetchMock = jest.fn();
const appState = jest.spyOn(AppState, 'addEventListener');

const reply = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce({ ok: status < 400, status, json: async () => body });
const flush = () => jest.advanceTimersByTimeAsync(0);
const addresses = () => jest.mocked(io).mock.calls.map(([url]) => url);

beforeEach(async () => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  await AsyncStorage.clear();
  sockets = [];
  session = SESSION;
  askPcs = jest.fn(async () => [makePc()]);
  globalThis.fetch = fetchMock;
  jest.mocked(SecureStore.getItem).mockReturnValue(JSON.stringify(SAVED_PC));
  jest.mocked(io).mockImplementation((() => {
    const socket = makeSocket();
    sockets.push(socket);
    return socket;
  }) as unknown as typeof io);
  jest.mocked(createCloudClient).mockImplementation((_, onSessionEnded) => {
    endSession = () => {
      session = null;
      onSessionEnded();
    };
    return {
      getSession: () => session,
      login: async () => void (session = SESSION),
      loginWithQr: async () => void (session = SESSION),
      logout: cloudLogout,
      listPcs: askPcs,
    };
  });
});
afterEach(() => jest.useRealTimers());

function start() {
  const service = createSocketDeckService('https://tapdeck.example');
  const seen: ConnectionStatus[] = [];
  service.onChange(() => {
    if (seen.at(-1) !== service.getStatus()) seen.push(service.getStatus());
  });
  return { service, seen, socket: sockets[0]! };
}

describe('account and computer', () => {
  it('connects to the chosen computer when the app opens, and renews the session', () => {
    const { service } = start();

    expect(service.getStatus()).toBe('connecting');
    expect(io).toHaveBeenCalledWith(
      'http://192.168.0.9:3737/device',
      expect.objectContaining({ auth: { token: TOKEN, protocolVersion: PROTOCOL_VERSION } }),
    );
    expect(askPcs).toHaveBeenCalledTimes(1);
  });

  it('does not connect anywhere without an account or a computer', async () => {
    jest.mocked(SecureStore.getItem).mockReturnValue(null);
    session = null;
    const { service } = start();
    const changed = jest.fn();
    service.onChange(changed);
    expect(service.getAccount()).toBeNull();

    await service.loginWithQr('qr');

    expect(service.getAccount()).toEqual(SESSION.account);
    expect(changed).toHaveBeenCalled();
    expect(io).not.toHaveBeenCalled();

    service.choosePc(makePc());
    expect(addresses()).toEqual(['http://192.168.0.9:3737/device']);
    expect(service.getPc()).toMatchObject({ id: 'pc-1', name: 'PC-TESTE' });
    expect(SecureStore.setItem).toHaveBeenCalledWith('tapdeck.pc', JSON.stringify(SAVED_PC));
  });

  it('changes to another computer, dropping the first', () => {
    const { service, socket } = start();

    service.choosePc(makePc({ id: 'pc-2', host: '192.168.0.20' }));

    expect(socket.disconnect).toHaveBeenCalled();
    expect(addresses()[1]).toBe('http://192.168.0.20:3737/device');
  });

  it('does not drop the connection when the same computer is chosen again', () => {
    const { service, socket } = start();
    socket.fire('server:hello', hello());

    service.choosePc(makePc());

    expect(sockets).toHaveLength(1);
    expect(service.getStatus()).toBe('connected');
  });

  it.each([
    ['the person leaves', (service: ReturnType<typeof start>['service']) => service.logout()],
    ['the cloud ends the session', () => endSession()],
  ])('forgets the computer and the deck when %s', async (_, leave) => {
    const { service, socket } = start();
    reply(200, DEFAULT_LAYOUT);
    await service.getLayout();
    expect(await service.getCachedLayout()).not.toBeNull();

    leave(service);

    expect(service.getPc()).toBeNull();
    expect(service.getStatus()).toBe('idle');
    expect(socket.disconnect).toHaveBeenCalled();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('tapdeck.pc');
    expect(await service.getCachedLayout()).toBeNull();
  });
});

describe('connection', () => {
  it('knows what is on only while the computer can tell', () => {
    const { service, socket } = start();
    socket.fire('server:hello', hello());
    socket.fire('toggles:changed', { active: ['sound', 'from_a_newer_pc'] });
    socket.fire('toggles:changed', 'garbage');
    expect(service.getActiveToggles()).toEqual(['sound', 'from_a_newer_pc']);

    socket.fire('disconnect', 'transport close');
    expect(service.getActiveToggles()).toEqual([]);

    socket.fire('toggles:changed', { active: ['sound'] });
    service.disconnect();
    expect(service.getActiveToggles()).toEqual([]);
  });

  it('shows reconnecting, then offline after some failures, and recovers', () => {
    const { service, seen, socket } = start();

    socket.fire('server:hello', hello());
    socket.fire('disconnect', 'transport close');
    for (let attempt = 0; attempt < 4; attempt += 1) socket.fire('connect_error', new Error());
    expect(service.getIssue()).toBe('UNREACHABLE');
    socket.fire('server:hello', hello());

    expect(seen).toEqual(['connected', 'reconnecting', 'offline', 'connected']);
    expect(service.getIssue()).toBeNull();
  });

  it('connects again when the computer closes the connection', () => {
    const { socket } = start();
    socket.fire('server:hello', hello());
    socket.active = false;

    socket.fire('disconnect', 'io server disconnect');

    expect(socket.connect).toHaveBeenCalled();
  });

  it('tries again at once when the app comes back while offline', () => {
    const { service } = start();
    service.disconnect();
    const onChange = appState.mock.calls[0]![1];

    onChange('background');
    expect(sockets).toHaveLength(1);
    onChange('active');

    expect(sockets).toHaveLength(2);
    expect(service.getStatus()).toBe('reconnecting');
  });

  it('asks the cloud for the new address when the computer does not answer', async () => {
    const { socket, service } = start();
    await flush();
    askPcs.mockResolvedValue([makePc({ host: '192.168.0.77', name: 'PC-NOVO' })]);

    for (let attempt = 0; attempt < 3; attempt += 1) socket.fire('connect_error', new Error());
    await flush();

    expect(askPcs).toHaveBeenCalledTimes(2);
    expect(addresses()[1]).toBe('http://192.168.0.77:3737/device');
    expect(service.getPc()?.name).toBe('PC-NOVO');
  });

  it('asks for the address right away when the person wants to connect', async () => {
    const { service } = start();
    service.disconnect();
    await flush();
    askPcs.mockResolvedValue([makePc({ host: '192.168.0.77' })]);

    service.connect();
    await flush();

    expect(addresses().at(-1)).toBe('http://192.168.0.77:3737/device');
  });

  it('keeps trying the old address while there is no internet', async () => {
    const { socket, service } = start();
    askPcs.mockRejectedValue(new CloudError('UNREACHABLE'));

    for (let attempt = 0; attempt < 3; attempt += 1) socket.fire('connect_error', new Error());
    await flush();

    expect(sockets).toHaveLength(1);
    expect(service.getPc()?.name).toBe('PC-TESTE');
  });

  it('does not drop a working connection when the cloud gives another address', async () => {
    askPcs.mockResolvedValue([makePc({ host: '192.168.0.77' })]);
    const { service, socket } = start();
    socket.fire('server:hello', hello());
    await flush();

    expect(sockets).toHaveLength(1);
    expect(service.getStatus()).toBe('connected');
  });

  it('goes back to the list when the computer left the account', async () => {
    askPcs.mockResolvedValue([]);
    const { service } = start();
    await flush();

    expect(service.getPc()).toBeNull();
    expect(service.getAccount()).not.toBeNull();
  });
});

describe('refused by the computer', () => {
  it('waits for the computer to learn about this phone, without leaving the account', async () => {
    const { service, socket } = start();
    await flush();

    socket.refuse('UNAUTHORIZED');
    expect(askPcs).toHaveBeenCalledTimes(2);
    expect(service.getStatus()).toBe('connecting');
    await jest.advanceTimersByTimeAsync(1000);
    expect(socket.connect).toHaveBeenCalledTimes(1);

    socket.fire('server:hello', hello());
    expect(service.getStatus()).toBe('connected');
    expect(service.getAccount()).not.toBeNull();
  });

  it('says why after some tries', () => {
    const { service, socket } = start();

    for (let attempt = 0; attempt < 3; attempt += 1) socket.refuse('PROTOCOL_MISMATCH');

    expect(service.getStatus()).toBe('offline');
    expect(service.getIssue()).toBe('PROTOCOL_MISMATCH');
  });

  it('never presses on another computer that took the address', async () => {
    const { service, socket } = start();

    socket.fire('server:hello', hello({ pcId: 'pc-2' }));

    expect(service.getStatus()).toBe('connecting');
    expect(socket.disconnect).toHaveBeenCalled();
    expect(await service.press('main-1')).toMatchObject({ ok: false });
    expect(socket.emitWithAck).not.toHaveBeenCalled();
    // Espera antes de tentar de novo, em vez de insistir sem parar.
    expect(socket.connect).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1000);
    expect(socket.connect).toHaveBeenCalledTimes(1);
  });
});

describe('press', () => {
  it('sends only the request and button ids', async () => {
    const { service, socket } = start();
    socket.fire('server:hello', hello());

    expect(await service.press('main-1')).toEqual({ ok: true, durationMs: 3 });
    await service.press('main-1');

    const payloads = socket.emitWithAck.mock.calls.map((call: unknown[]) => call[1]);
    expect(payloads).toEqual([
      { requestId: expect.any(String), buttonId: 'main-1' },
      { requestId: expect.any(String), buttonId: 'main-1' },
    ]);
    expect(payloads[0]).not.toEqual(payloads[1]);
  });

  it('does not queue a press while disconnected', async () => {
    const { service, socket } = start();

    expect(await service.press('main-1')).toMatchObject({ ok: false });
    expect(socket.emitWithAck).not.toHaveBeenCalled();
  });
});

describe('layout', () => {
  it('downloads with the token and only reloads when the revision changes', async () => {
    const { service, socket } = start();
    const changed = jest.fn();
    service.onLayoutChanged(changed);

    socket.fire('server:hello', hello());
    expect(changed).toHaveBeenCalledTimes(1);

    reply(200, DEFAULT_LAYOUT);
    expect((await service.getLayout()).pages).toHaveLength(2);
    expect(fetchMock.mock.calls[0][0]).toBe('http://192.168.0.9:3737/api/layout');
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ Authorization: `Bearer ${TOKEN}` });

    socket.fire('server:hello', hello());
    expect(changed).toHaveBeenCalledTimes(1);
    socket.fire('layout:changed', { revision: 7 });
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it('keeps the last deck for when there is no connection', async () => {
    const { service } = start();
    reply(200, DEFAULT_LAYOUT);
    await service.getLayout();
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));

    await expect(service.getLayout()).rejects.toThrow();

    expect(await service.getCachedLayout()).toEqual(DEFAULT_LAYOUT);
  });

  it('does not keep the deck that arrives after leaving the account', async () => {
    const { service } = start();
    let answer = () => {};
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        answer = () => resolve({ ok: true, status: 200, json: async () => DEFAULT_LAYOUT });
      }),
    );
    const pending = service.getLayout();

    service.logout();
    answer();
    await pending;

    expect(await service.getCachedLayout()).toBeNull();
  });

  it('ignores a saved deck from another version', async () => {
    await AsyncStorage.setItem('tapdeck.deck', '{"revision":1,"pages":[{"id":"broken"}]}');

    expect(await start().service.getCachedLayout()).toBeNull();
  });

  it.each([
    ['the computer refuses', 401, { code: 'UNAUTHORIZED', message: 'Unknown device' }],
    ['it is outside the contract', 200, { revision: 1, pages: [{ id: 'broken' }] }],
  ])('rejects the layout when %s', async (_, status, body) => {
    const { service } = start();
    reply(status, body);

    await expect(service.getLayout()).rejects.toThrow();
    expect(service.getAccount()).not.toBeNull();
  });
});

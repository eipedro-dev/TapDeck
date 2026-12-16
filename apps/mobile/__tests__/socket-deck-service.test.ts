import {
  buildPairingUrl,
  DEFAULT_LAYOUT,
  PROTOCOL_VERSION,
  type ConnectionStatus,
} from '@tapdeck/shared';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';
import { io } from 'socket.io-client';
import { createSocketDeckService } from '../src/core/socket-deck-service';

jest.mock('socket.io-client', () => ({ io: jest.fn() }));
jest.mock('expo-secure-store', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  deleteItemAsync: jest.fn(async () => {}),
}));

const TOKEN = 't'.repeat(43);
const SAVED = { host: '192.168.0.9', port: 3737, token: TOKEN, name: 'PC-TESTE' };
const QR = buildPairingUrl({ host: '192.168.0.9', port: 3737, code: 'c'.repeat(22) });

/** Socket controlado pelo teste: `fire` simula o que viria da rede. */
function makeSocket() {
  const handlers = new Map<string, (data?: unknown) => void>();
  return {
    connected: false,
    active: true,
    on: jest.fn((event: string, handler: (data?: unknown) => void) => handlers.set(event, handler)),
    removeAllListeners: jest.fn(() => handlers.clear()),
    connect: jest.fn(),
    disconnect: jest.fn(),
    timeout: jest.fn().mockReturnThis(),
    emitWithAck: jest.fn(async () => ({ ok: true, durationMs: 3 })),
    fire(event: string, data?: unknown) {
      if (event === 'connect') this.connected = true;
      if (event === 'disconnect') this.connected = false;
      handlers.get(event)?.(data);
    },
  };
}

let sockets: ReturnType<typeof makeSocket>[];
const fetchMock = jest.fn();
const appState = jest.spyOn(AppState, 'addEventListener');

const reply = (status: number, body: unknown) =>
  fetchMock.mockResolvedValueOnce({ ok: status < 400, status, json: async () => body });

beforeEach(() => {
  jest.clearAllMocks();
  sockets = [];
  globalThis.fetch = fetchMock;
  jest.mocked(SecureStore.getItem).mockReturnValue(null);
  jest.mocked(io).mockImplementation((() => {
    const socket = makeSocket();
    sockets.push(socket);
    return socket;
  }) as unknown as typeof io);
});

function startPaired() {
  jest.mocked(SecureStore.getItem).mockReturnValue(JSON.stringify(SAVED));
  const service = createSocketDeckService();
  const seen: ConnectionStatus[] = [];
  service.onStatus((status) => seen.push(status));
  return { service, seen, socket: sockets[0]! };
}

describe('pairing', () => {
  it('exchanges the QR code for a token, saves it and connects', async () => {
    const service = createSocketDeckService();
    reply(200, { deviceId: 'd1', token: TOKEN, serverName: 'PC-TESTE' });

    await service.pair(QR);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://192.168.0.9:3737/api/pairing/claim');
    expect(JSON.parse(init.body)).toEqual({
      code: 'c'.repeat(22),
      deviceName: expect.any(String),
    });
    expect(SecureStore.setItem).toHaveBeenCalledWith('tapdeck.server', JSON.stringify(SAVED));
    expect(service.getServerName()).toBe('PC-TESTE');
    expect(service.getStatus()).toBe('connecting');

    sockets[0]!.fire('connect');
    expect(service.getStatus()).toBe('connected');
  });

  it.each([
    ['a QR that is not from Tapdeck', 'https://example.com', 'PAIRING_INVALID'],
    ['another protocol version', QR.replace(/v=\d+$/, 'v=99'), 'PROTOCOL_MISMATCH'],
  ])('refuses %s without using the network', async (_, qr, code) => {
    await expect(createSocketDeckService().pair(qr)).rejects.toMatchObject({ code });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports an expired code and stays unpaired', async () => {
    const service = createSocketDeckService();
    reply(410, { code: 'PAIRING_EXPIRED', message: 'expired' });

    await expect(service.pair(QR)).rejects.toMatchObject({ code: 'PAIRING_EXPIRED' });
    expect(service.getServerName()).toBeNull();
    expect(io).not.toHaveBeenCalled();
  });

  it('reports when the computer does not answer', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));

    await expect(createSocketDeckService().pair(QR)).rejects.toMatchObject({
      code: 'UNREACHABLE',
    });
  });

  it('ignores a saved computer that cannot be read', () => {
    jest.mocked(SecureStore.getItem).mockReturnValue('{ broken');

    expect(createSocketDeckService().getServerName()).toBeNull();
  });
});

describe('connection', () => {
  it('connects to the saved computer when the app opens', () => {
    const { service } = startPaired();

    expect(service.getStatus()).toBe('connecting');
    expect(io).toHaveBeenCalledWith(
      'http://192.168.0.9:3737/device',
      expect.objectContaining({ auth: { token: TOKEN, protocolVersion: PROTOCOL_VERSION } }),
    );
  });

  it('shows reconnecting, then offline after some failures, and recovers', () => {
    const { seen, socket } = startPaired();

    socket.fire('connect');
    socket.fire('disconnect');
    for (let attempt = 0; attempt < 4; attempt += 1) socket.fire('connect_error', new Error());
    socket.fire('connect');

    expect(seen).toEqual(['connected', 'reconnecting', 'offline', 'connected']);
  });

  it('connects again when the server closes the socket', () => {
    const { socket } = startPaired();
    socket.active = false;

    socket.fire('disconnect');

    expect(socket.connect).toHaveBeenCalled();
  });

  it('forgets the computer when the token is refused', () => {
    const { service, socket } = startPaired();

    socket.fire(
      'connect_error',
      Object.assign(new Error('UNAUTHORIZED'), { data: { code: 'UNAUTHORIZED' } }),
    );

    expect(service.getServerName()).toBeNull();
    expect(service.getStatus()).toBe('idle');
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('tapdeck.server');
    expect(socket.disconnect).toHaveBeenCalled();
  });

  it('tries again at once when the app comes back while offline', () => {
    const { service } = startPaired();
    service.disconnect();
    const onChange = appState.mock.calls[0]![1];

    onChange('background');
    expect(sockets).toHaveLength(1);
    onChange('active');

    expect(sockets).toHaveLength(2);
    expect(service.getStatus()).toBe('reconnecting');
  });
});

describe('press', () => {
  it('sends only the request and button ids', async () => {
    const { service, socket } = startPaired();
    socket.fire('connect');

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
    const { service, socket } = startPaired();

    expect(await service.press('main-1')).toMatchObject({ ok: false });
    expect(socket.emitWithAck).not.toHaveBeenCalled();
  });
});

describe('layout', () => {
  const hello = (revision: number) => ({
    pcId: 'pc-1',
    serverName: 'PC',
    protocolVersion: PROTOCOL_VERSION,
    revision,
  });

  it('downloads with the token and only reloads when the revision changes', async () => {
    const { service, socket } = startPaired();
    const changed = jest.fn();
    service.onLayoutChanged(changed);

    socket.fire('server:hello', hello(DEFAULT_LAYOUT.revision));
    expect(changed).toHaveBeenCalledTimes(1);

    reply(200, DEFAULT_LAYOUT);
    expect((await service.getLayout()).pages).toHaveLength(2);
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ Authorization: `Bearer ${TOKEN}` });

    socket.fire('server:hello', hello(DEFAULT_LAYOUT.revision));
    expect(changed).toHaveBeenCalledTimes(1);
    socket.fire('layout:changed', { revision: 7 });
    expect(changed).toHaveBeenLastCalledWith(7);
  });

  it('forgets the computer when the token is refused', async () => {
    const { service } = startPaired();
    reply(401, { code: 'UNAUTHORIZED', message: 'Unknown device' });

    await expect(service.getLayout()).rejects.toThrow('401');
    expect(service.getServerName()).toBeNull();
  });

  it('rejects a layout outside the contract', async () => {
    const { service } = startPaired();
    reply(200, { revision: 1, pages: [{ id: 'broken' }] });

    await expect(service.getLayout()).rejects.toThrow();
  });
});

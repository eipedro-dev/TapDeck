import {
  ApiErrorBody,
  ButtonPressResult,
  EVENTS,
  isProtocolCompatible,
  LayoutChanged,
  LayoutSchema,
  NAMESPACES,
  PairingClaimResult,
  parsePairingUrl,
  PROTOCOL_VERSION,
  ServerHello,
  type ConnectionStatus,
  type PairingClaimInput,
} from '@tapdeck/shared';
import Constants from 'expo-constants';
import { AppState } from 'react-native';
import { io, type Socket } from 'socket.io-client';
import { PAIRING_ERROR_CODES, PairingError, type DeckService } from './deck-service';
import {
  clearPairedServer,
  loadPairedServer,
  savePairedServer,
  type PairedServer,
} from './paired-server';

const REQUEST_TIMEOUT_MS = 5000;
const PRESS_TIMEOUT_MS = 3000;
const RECONNECT_DELAY_MS = 500;
const RECONNECT_DELAY_MAX_MS = 10_000;
/** Falhas seguidas até mostrar "Sem conexão". As tentativas continuam por trás. */
const FAILURES_UNTIL_OFFLINE = 3;

const baseUrl = ({ host, port }: Pick<PairedServer, 'host' | 'port'>) => `http://${host}:${port}`;

async function request(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Troca o código do QR por um token. */
async function claimPairing(qrContent: string): Promise<PairedServer> {
  const payload = parsePairingUrl(qrContent.trim());
  if (!payload) throw new PairingError('PAIRING_INVALID');
  if (!isProtocolCompatible(payload.version)) throw new PairingError('PROTOCOL_MISMATCH');

  const input: PairingClaimInput = {
    code: payload.code,
    deviceName: (Constants.deviceName ?? 'Celular').slice(0, 64),
  };
  const response = await request(`${baseUrl(payload)}/api/pairing/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }).catch(() => {
    throw new PairingError('UNREACHABLE');
  });
  const body: unknown = await response.json();
  if (!response.ok) {
    const { code } = ApiErrorBody.parse(body);
    const known = PAIRING_ERROR_CODES.find((candidate) => candidate === code);
    throw known ? new PairingError(known) : new Error(code);
  }
  const { token, serverName } = PairingClaimResult.parse(body);
  return { host: payload.host, port: payload.port, token, name: serverName };
}

/** Fala com o servidor do PC: HTTP para parear e baixar o layout, Socket.IO para o resto. */
export function createSocketDeckService(): DeckService {
  let server = loadPairedServer();
  let socket: Socket | null = null;
  let status: ConnectionStatus = 'idle';
  let failures = 0;
  let loadedRevision: number | null = null;
  let presses = 0;
  const statusListeners = new Set<(status: ConnectionStatus) => void>();
  const layoutListeners = new Set<(revision: number) => void>();

  const setStatus = (next: ConnectionStatus) => {
    if (status === next) return;
    status = next;
    statusListeners.forEach((listener) => listener(next));
  };
  const notifyLayout = (revision: number) =>
    layoutListeners.forEach((listener) => listener(revision));

  const close = () => {
    socket?.removeAllListeners();
    socket?.disconnect();
    socket = null;
  };

  const forget = () => {
    close();
    server = null;
    loadedRevision = null;
    clearPairedServer();
    setStatus('idle');
  };

  const connect = () => {
    if (!server || status === 'connected') return;
    close();
    failures = 0;
    setStatus(status === 'idle' ? 'connecting' : 'reconnecting');

    const next = io(`${baseUrl(server)}${NAMESPACES.device}`, {
      transports: ['websocket'],
      forceNew: true,
      timeout: REQUEST_TIMEOUT_MS,
      reconnectionDelay: RECONNECT_DELAY_MS,
      reconnectionDelayMax: RECONNECT_DELAY_MAX_MS,
      auth: { token: server.token, protocolVersion: PROTOCOL_VERSION },
    });
    socket = next;

    next.on('connect', () => {
      failures = 0;
      setStatus('connected');
    });
    next.on('disconnect', () => {
      setStatus('reconnecting');
      // Quando é o servidor que encerra, o Socket.IO não tenta de novo sozinho.
      if (!next.active) next.connect();
    });
    next.on('connect_error', (error: Error & { data?: { code?: string } }) => {
      // Token recusado: este celular não está mais pareado.
      if (error.data?.code === 'UNAUTHORIZED') return forget();
      failures += 1;
      if (failures >= FAILURES_UNTIL_OFFLINE || !next.active) setStatus('offline');
    });
    next.on(EVENTS.serverHello, (data: unknown) => {
      const hello = ServerHello.safeParse(data);
      // Também cobre o layout que não carregou porque o PC estava fora do ar.
      if (hello.success && hello.data.revision !== loadedRevision) {
        notifyLayout(hello.data.revision);
      }
    });
    next.on(EVENTS.layoutChanged, (data: unknown) => {
      const changed = LayoutChanged.safeParse(data);
      if (changed.success) notifyLayout(changed.data.revision);
    });
  };

  // Ao voltar para o app, tenta na hora em vez de esperar a próxima tentativa.
  AppState.addEventListener('change', (state) => {
    if (state === 'active' && status === 'offline') connect();
  });
  connect();

  return {
    demo: false,
    getStatus: () => status,
    onStatus: (listener) => {
      statusListeners.add(listener);
      return () => statusListeners.delete(listener);
    },
    onLayoutChanged: (listener) => {
      layoutListeners.add(listener);
      return () => layoutListeners.delete(listener);
    },
    connect,
    disconnect: () => {
      close();
      setStatus('offline');
    },
    press: async (buttonId) => {
      // Sem conexão, o Socket.IO guardaria o toque para depois: melhor recusar.
      if (!socket?.connected) return { ok: false, errorCode: 'ACTION_FAILED', durationMs: 0 };
      presses += 1;
      const requestId = `${Date.now().toString(36)}-${presses}`;
      const ack: unknown = await socket
        .timeout(PRESS_TIMEOUT_MS)
        .emitWithAck(EVENTS.buttonPress, { requestId, buttonId });
      return ButtonPressResult.parse(ack);
    },
    getLayout: async () => {
      if (!server) throw new Error('Not paired');
      const response = await request(`${baseUrl(server)}/api/layout`, {
        headers: { Authorization: `Bearer ${server.token}` },
      });
      if (response.status === 401) forget();
      if (!response.ok) throw new Error(`Layout request failed: ${response.status}`);
      const layout = LayoutSchema.parse(await response.json());
      loadedRevision = layout.revision;
      return layout;
    },
    getServerName: () => server?.name ?? null,
    pair: async (qrContent) => {
      const claimed = await claimPairing(qrContent);
      savePairedServer(claimed);
      close();
      server = claimed;
      loadedRevision = null;
      setStatus('idle');
      connect();
    },
    forget,
    // O envio de imagens ainda não existe no servidor (T2.5).
    getImageSource: () => undefined,
  };
}

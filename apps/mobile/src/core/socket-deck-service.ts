import {
  ButtonPressResult,
  EVENTS,
  LayoutChanged,
  LayoutSchema,
  NAMESPACES,
  PROTOCOL_VERSION,
  ServerHello,
  TogglesChanged,
} from '@tapdeck/shared';
import { AppState } from 'react-native';
import { io, type Socket } from 'socket.io-client';
import { createCloudClient } from './cloud-client';
import { cacheDeck, clearCachedDeck, loadCachedDeck } from './deck-cache';
import type { ConnectionIssue, ConnectionStatus, DeckService } from './deck-service';
import { fetchWithTimeout } from './http';
import { savedPc, type SavedPc } from './vault';

const REQUEST_TIMEOUT_MS = 5000;
const PRESS_TIMEOUT_MS = 3000;
const RECONNECT_DELAY_MS = 500;
const RECONNECT_DELAY_MAX_MS = 10_000;
/** Falhas seguidas até mostrar "Sem conexão". As tentativas continuam por trás. */
const FAILURES_UNTIL_OFFLINE = 3;
/** A cada tantas falhas, pergunta à nuvem de novo onde o PC está. */
const FAILURES_PER_LOOKUP = 6;

const NO_TOGGLES: readonly string[] = [];

const addressOf = ({ host, port }: SavedPc) => `http://${host}:${port}`;

const issueOf = (code?: string): ConnectionIssue =>
  code === 'UNAUTHORIZED' || code === 'PROTOCOL_MISMATCH' ? code : 'UNREACHABLE';

/**
 * A conta e a lista de PCs vêm da nuvem; o deck e os toques vão direto ao PC, pelo Wi-Fi, e
 * funcionam com a nuvem fora do ar.
 */
export function createSocketDeckService(cloudBaseUrl: string): DeckService {
  const listeners = new Set<() => void>();
  const layoutListeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  const notifyLayout = () => layoutListeners.forEach((listener) => listener());

  let pc = savedPc.load();
  let socket: Socket | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let status: ConnectionStatus = 'idle';
  let issue: ConnectionIssue | null = null;
  let failures = 0;
  let loadedRevision: number | null = null;
  let presses = 0;
  let activeToggles = NO_TOGGLES;

  const setStatus = (next: ConnectionStatus) => {
    if (status === next) return;
    status = next;
    notify();
  };

  const close = () => {
    clearTimeout(retryTimer);
    socket?.removeAllListeners();
    socket?.disconnect();
    socket = null;
    activeToggles = NO_TOGGLES;
  };

  const selectPc = (next: SavedPc | null) => {
    close();
    pc = next;
    savedPc.save(next);
    loadedRevision = null;
    issue = null;
    status = 'idle';
    notify();
    connect();
  };

  const leaveAccount = () => {
    clearCachedDeck();
    selectPc(null);
  };
  const cloud = createCloudClient(cloudBaseUrl, leaveAccount);

  /** Pergunta à nuvem se o PC mudou de endereço ou saiu da conta. Sem internet, nada muda. */
  const lookUpPc = async () => {
    const asked = pc;
    if (!asked) return;
    const pcs = await cloud.listPcs().catch(() => null);
    if (!pcs || pc !== asked) return;

    const found = pcs.find(({ id }) => id === asked.id);
    if (!found) return selectPc(null);
    const { name, host, port } = found;
    if (host === null || port === null) return;
    const current = { id: asked.id, name, host, port };
    const moved = addressOf(current) !== addressOf(asked);
    if (moved && status !== 'connected') return selectPc(current);
    if (moved || name !== asked.name) {
      pc = current;
      savedPc.save(current);
      notify();
    }
  };

  function connect() {
    const session = cloud.getSession();
    if (!pc || !session || status === 'connected') return;
    const target = pc;
    close();
    failures = 0;
    setStatus(status === 'idle' ? 'connecting' : 'reconnecting');

    const next = io(`${addressOf(target)}${NAMESPACES.device}`, {
      transports: ['websocket'],
      forceNew: true,
      timeout: REQUEST_TIMEOUT_MS,
      reconnectionDelay: RECONNECT_DELAY_MS,
      reconnectionDelayMax: RECONNECT_DELAY_MAX_MS,
      auth: { token: session.deviceToken, protocolVersion: PROTOCOL_VERSION },
    });
    socket = next;

    const fail = (reason: ConnectionIssue) => {
      failures += 1;
      issue = reason;
      if (failures >= FAILURES_UNTIL_OFFLINE) setStatus('offline');
      // Recusado, o PC respondeu: vale perguntar já se o celular ou ele saíram da conta.
      const firstLookup = reason === 'UNAUTHORIZED' ? 1 : FAILURES_UNTIL_OFFLINE;
      if (failures % FAILURES_PER_LOOKUP === firstLookup) void lookUpPc();
      // Quando é o PC que recusa ou encerra, o Socket.IO não tenta de novo sozinho.
      if (!next.active) {
        const delay = Math.min(RECONNECT_DELAY_MS * 2 ** failures, RECONNECT_DELAY_MAX_MS);
        retryTimer = setTimeout(() => next.connect(), delay);
      }
    };

    next.on('connect_error', (error: Error & { data?: { code?: string } }) =>
      fail(issueOf(error.data?.code)),
    );
    next.on('disconnect', (reason) => {
      // Só acontece quando o próprio app larga o PC errado, abaixo.
      if (reason === 'io client disconnect') return;
      activeToggles = NO_TOGGLES;
      setStatus('reconnecting');
      if (!next.active) next.connect();
    });
    next.on(EVENTS.serverHello, (data: unknown) => {
      const hello = ServerHello.safeParse(data);
      // O endereço pode ter passado para outro PC da conta: um toque iria para o lugar errado.
      if (!hello.success || hello.data.pcId !== target.id) {
        next.disconnect();
        return fail('UNREACHABLE');
      }
      failures = 0;
      issue = null;
      setStatus('connected');
      // Também cobre o layout que não carregou porque o PC estava fora do ar.
      if (hello.data.revision !== loadedRevision) notifyLayout();
    });
    next.on(EVENTS.layoutChanged, (data: unknown) => {
      if (LayoutChanged.safeParse(data).success) notifyLayout();
    });
    next.on(EVENTS.togglesChanged, (data: unknown) => {
      const toggles = TogglesChanged.safeParse(data);
      if (!toggles.success) return;
      activeToggles = toggles.data.active;
      notify();
    });
  }

  /** Tenta o endereço conhecido e, junto, confere com a nuvem se ele mudou. */
  const connectNow = () => {
    connect();
    void lookUpPc();
  };
  // Ao voltar para o app, tenta na hora em vez de esperar a próxima tentativa.
  AppState.addEventListener('change', (state) => {
    if (state === 'active' && status === 'offline') connectNow();
  });
  // Ao abrir, a consulta também renova a sessão, que vence sem uso.
  connectNow();

  return {
    demo: false,
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onLayoutChanged: (listener) => {
      layoutListeners.add(listener);
      return () => layoutListeners.delete(listener);
    },

    getAccount: () => cloud.getSession()?.account ?? null,
    login: (input) => cloud.login(input).then(notify),
    loginWithQr: (content) => cloud.loginWithQr(content).then(notify),
    logout: () => {
      cloud.logout();
      leaveAccount();
    },

    listPcs: cloud.listPcs,
    getPc: () => pc,
    choosePc: ({ id, name, host, port }) => {
      if (host === null || port === null) return;
      if (id !== pc?.id || status !== 'connected') selectPc({ id, name, host, port });
    },

    getStatus: () => status,
    getIssue: () => issue,
    getActiveToggles: () => activeToggles,
    connect: connectNow,
    disconnect: () => {
      close();
      setStatus('offline');
    },
    press: async (buttonId) => {
      // Sem conexão, o Socket.IO guardaria o toque para depois: melhor recusar.
      if (!socket || status !== 'connected') {
        return { ok: false, errorCode: 'ACTION_FAILED', durationMs: 0 };
      }
      presses += 1;
      const requestId = `${Date.now().toString(36)}-${presses}`;
      const ack: unknown = await socket
        .timeout(PRESS_TIMEOUT_MS)
        .emitWithAck(EVENTS.buttonPress, { requestId, buttonId });
      return ButtonPressResult.parse(ack);
    },

    getLayout: async () => {
      const session = cloud.getSession();
      if (!pc || !session) throw new Error('No computer chosen');
      const response = await fetchWithTimeout(`${addressOf(pc)}/api/layout`, REQUEST_TIMEOUT_MS, {
        headers: { Authorization: `Bearer ${session.deviceToken}` },
      });
      if (!response.ok) throw new Error(`Layout request failed: ${response.status}`);
      const layout = LayoutSchema.parse(await response.json());
      // Se a conta mudou no meio, este deck não é dela.
      if (cloud.getSession()?.deviceToken === session.deviceToken) {
        loadedRevision = layout.revision;
        cacheDeck(layout);
      }
      return layout;
    },
    getCachedLayout: loadCachedDeck,
    // O envio de imagens ainda não existe (T2.5).
    getImageSource: () => undefined,
  };
}

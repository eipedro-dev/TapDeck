import { DEFAULT_LAYOUT, type ConnectionStatus } from '@tapdeck/shared';
import { PairingError, type DeckService } from '../core/deck-service';

const SERVER_NAME = 'PC-PEDRO';
/** Códigos que falham de propósito, para ver os estados de erro. */
export const INVALID_CODE = '000000';
export const EXPIRED_CODE = '111111';

const LAYOUT_DELAY_MS = 300;
const PAIR_DELAY_MS = 500;
const CONNECT_DELAY_MS = 900;
const PRESS_DELAY_MS = 40;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Simula o servidor em memória: sem rede e sem câmera. */
export function createMockDeckService(): DeckService {
  let status: ConnectionStatus = 'idle';
  let serverName: string | null = null;
  let connectTimer: ReturnType<typeof setTimeout> | undefined;
  const statusListeners = new Set<(status: ConnectionStatus) => void>();

  const setStatus = (next: ConnectionStatus) => {
    status = next;
    statusListeners.forEach((listener) => listener(next));
  };

  const connect = () => {
    if (!serverName || status === 'connected') return;
    clearTimeout(connectTimer);
    setStatus(status === 'offline' ? 'reconnecting' : 'connecting');
    connectTimer = setTimeout(() => setStatus('connected'), CONNECT_DELAY_MS);
  };

  return {
    demo: true,
    getStatus: () => status,
    onStatus: (listener) => {
      statusListeners.add(listener);
      return () => statusListeners.delete(listener);
    },
    // O layout do mock nunca muda.
    onLayoutChanged: () => () => {},
    connect,
    disconnect: () => {
      clearTimeout(connectTimer);
      setStatus('offline');
    },
    press: async () => {
      if (status !== 'connected') return { ok: false, errorCode: 'ACTION_FAILED', durationMs: 0 };
      await wait(PRESS_DELAY_MS);
      return { ok: true, durationMs: PRESS_DELAY_MS };
    },
    getLayout: async () => {
      await wait(LAYOUT_DELAY_MS);
      return DEFAULT_LAYOUT;
    },
    getServerName: () => serverName,
    pair: async (code) => {
      await wait(PAIR_DELAY_MS);
      if (code === INVALID_CODE) throw new PairingError('PAIRING_INVALID');
      if (code === EXPIRED_CODE) throw new PairingError('PAIRING_EXPIRED');
      serverName = SERVER_NAME;
      connect();
    },
    forget: () => {
      clearTimeout(connectTimer);
      serverName = null;
      setStatus('idle');
    },
    getImageSource: () => undefined,
  };
}

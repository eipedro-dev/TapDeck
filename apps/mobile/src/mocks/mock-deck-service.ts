import type { ConnectionStatus } from '@tapdeck/shared';
import { PairingError, type DeckService } from '../core/deck-service';
import { MOCK_LAYOUT, PLAYLIST_COVER_ID } from './mock-layout';

const SERVER_NAME = 'PC-PEDRO';
const SCANNED_CODE = '482913';
/** Códigos que falham de propósito, para ver os estados de erro. */
export const INVALID_CODE = '000000';
export const EXPIRED_CODE = '111111';

const LAYOUT_DELAY_MS = 300;
const SCAN_DELAY_MS = 600;
const PAIR_DELAY_MS = 500;
const CONNECT_DELAY_MS = 900;
const PRESS_DELAY_MS = 40;

const IMAGES: Record<string, number> = {
  [PLAYLIST_COVER_ID]: require('../../assets/mock/playlist-cover.png'),
};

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
      return MOCK_LAYOUT;
    },
    getServerName: () => serverName,
    scanPairingCode: async () => {
      await wait(SCAN_DELAY_MS);
      return SCANNED_CODE;
    },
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
    getImageSource: (assetId) => IMAGES[assetId],
  };
}

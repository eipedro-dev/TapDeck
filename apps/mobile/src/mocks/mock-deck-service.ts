import { DEFAULT_LAYOUT, toggleOf, type Pc } from '@tapdeck/shared';
import { CloudError } from '../core/cloud-client';
import type { AccountSummary, ChosenPc, ConnectionStatus, DeckService } from '../core/deck-service';

/** Senha que falha de propósito, para ver o estado de erro. */
export const WRONG_PASSWORD = 'errada';

const ACCOUNT: AccountSummary = { name: 'Demonstração', email: 'demo@tapdeck.local' };

const makePc = (id: string, name: string, online: boolean): Pc => ({
  id,
  name,
  online,
  host: '192.168.0.10',
  port: 3737,
  version: '1.0.0',
  createdAt: 0,
  lastSeenAt: 0,
});
const PCS = [makePc('pc-1', 'PC-PEDRO', true), makePc('pc-2', 'NOTEBOOK', false)];

const BUTTONS = DEFAULT_LAYOUT.pages.flatMap(({ buttons }) => buttons);

const LAYOUT_DELAY_MS = 300;
const CLOUD_DELAY_MS = 500;
const CONNECT_DELAY_MS = 900;
const PRESS_DELAY_MS = 40;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Simula a nuvem e o PC em memória: sem rede e sem câmera. */
export function createMockDeckService(): DeckService {
  let account: AccountSummary | null = null;
  let pc: ChosenPc | null = null;
  let status: ConnectionStatus = 'idle';
  let activeToggles: readonly string[] = [];
  let connectTimer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  const setStatus = (next: ConnectionStatus) => {
    clearTimeout(connectTimer);
    status = next;
    notify();
  };

  const connect = () => {
    if (!pc || status === 'connected') return;
    setStatus(status === 'offline' ? 'reconnecting' : 'connecting');
    connectTimer = setTimeout(() => setStatus('connected'), CONNECT_DELAY_MS);
  };

  const enter = () => {
    account = ACCOUNT;
    notify();
  };

  return {
    demo: true,
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    // O layout do mock nunca muda.
    onLayoutChanged: () => () => {},

    getAccount: () => account,
    login: async ({ password }) => {
      await wait(CLOUD_DELAY_MS);
      if (password === WRONG_PASSWORD) throw new CloudError('UNAUTHORIZED');
      enter();
    },
    loginWithQr: () => wait(CLOUD_DELAY_MS).then(enter),
    logout: () => {
      account = null;
      pc = null;
      setStatus('idle');
    },

    listPcs: async () => {
      await wait(CLOUD_DELAY_MS);
      return PCS;
    },
    getPc: () => pc,
    choosePc: ({ id, name }) => {
      if (id === pc?.id) return;
      pc = { id, name };
      setStatus('idle');
      connect();
    },

    getStatus: () => status,
    getActiveToggles: () => activeToggles,
    getIssue: () => (status === 'offline' ? 'UNREACHABLE' : null),
    connect,
    disconnect: () => setStatus('offline'),
    press: async (buttonId) => {
      if (status !== 'connected') return { ok: false, errorCode: 'ACTION_FAILED', durationMs: 0 };
      await wait(PRESS_DELAY_MS);
      const button = BUTTONS.find(({ id }) => id === buttonId);
      const toggle = button && toggleOf(button);
      if (toggle) {
        activeToggles = activeToggles.includes(toggle)
          ? activeToggles.filter((active) => active !== toggle)
          : [...activeToggles, toggle];
        notify();
      }
      return { ok: true, durationMs: PRESS_DELAY_MS };
    },

    getLayout: async () => {
      await wait(LAYOUT_DELAY_MS);
      return DEFAULT_LAYOUT;
    },
    getCachedLayout: async () => null,
    getImageSource: () => undefined,
  };
}

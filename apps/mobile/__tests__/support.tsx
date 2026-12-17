import type { Button, ButtonPressResult, Layout, LoginInput, Page, Pc } from '@tapdeck/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import type { ComponentType, ReactNode } from 'react';
import { DeckProvider } from '../src/core/deck-provider';
import type {
  AccountSummary,
  ChosenPc,
  ConnectionIssue,
  ConnectionStatus,
  DeckService,
} from '../src/core/deck-service';
import { SettingsProvider } from '../src/core/settings-provider';

export const makeButton = (over: Partial<Button> = {}): Button => ({
  id: 'mute',
  pageId: 'page',
  row: 0,
  col: 0,
  label: 'Mudo',
  icon: { kind: 'builtin', key: 'volume-mute' },
  color: '#333333',
  action: { type: 'media', command: 'mute' },
  ...over,
});

/** Página com todas as células preenchidas. */
export const makePage = (cols: number, rows: number, over: Partial<Page> = {}): Page => ({
  id: 'page',
  name: 'Teste',
  cols,
  rows,
  position: 0,
  buttons: Array.from({ length: cols * rows }, (_, index) =>
    makeButton({
      id: `button-${index + 1}`,
      label: `Botão ${index + 1}`,
      row: Math.floor(index / cols),
      col: index % cols,
    }),
  ),
  ...over,
});

export const makePc = (over: Partial<Pc> = {}): Pc => ({
  id: 'pc-1',
  name: 'PC-TESTE',
  online: true,
  host: '192.168.0.9',
  port: 3737,
  version: '0.2.0',
  createdAt: 0,
  lastSeenAt: 0,
  ...over,
});

/** Serviço controlado pelo teste, sem timers. Começa com a conta aberta e um PC escolhido. */
export function makeService(initial: ConnectionStatus, pages: Page[] = [makePage(4, 3)]) {
  let status = initial;
  let activeToggles: readonly string[] = [];
  let pc: ChosenPc | null = { id: 'pc-1', name: 'PC-TESTE' };
  let account: AccountSummary | null = { name: 'Ana', email: 'ana@example.com' };
  const listeners = new Set<() => void>();
  const layoutListeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  const service = {
    demo: false,
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onLayoutChanged: (listener) => {
      layoutListeners.add(listener);
      return () => layoutListeners.delete(listener);
    },
    getAccount: () => account,
    login: jest.fn(async (_input: LoginInput) => {}),
    loginWithQr: jest.fn(async (_content: string) => {}),
    logout: jest.fn(() => {
      account = null;
      pc = null;
      notify();
    }),
    listPcs: jest.fn(async (): Promise<Pc[]> => [makePc()]),
    getPc: () => pc,
    choosePc: jest.fn(({ id, name }: Pc) => {
      pc = { id, name };
      notify();
    }),
    getStatus: () => status,
    getActiveToggles: () => activeToggles,
    getIssue: jest.fn((): ConnectionIssue | null => null),
    connect: jest.fn(),
    disconnect: jest.fn(),
    press: jest.fn(async (_buttonId: string): Promise<ButtonPressResult> => ({
      ok: true,
      durationMs: 1,
    })),
    getLayout: jest.fn(async () => ({ revision: 1, pages })),
    getCachedLayout: jest.fn(async (): Promise<Layout | null> => null),
    getImageSource: jest.fn(() => 1),
  } satisfies DeckService;
  const setStatus = (next: ConnectionStatus) => {
    status = next;
    notify();
  };
  const setActiveToggles = (next: readonly string[]) => {
    activeToggles = next;
    notify();
  };
  const setPc = (next: ChosenPc | null) => {
    pc = next;
    notify();
  };
  const setAccount = (next: AccountSummary | null) => {
    account = next;
    notify();
  };
  /** Como quando a web salva uma mudança: o PC avisa e o app busca o layout novo. */
  const changeLayout = (changed: Page[]) => {
    service.getLayout.mockResolvedValue({ revision: 2, pages: changed });
    layoutListeners.forEach((listener) => listener());
  };
  return { service, setStatus, setActiveToggles, setPc, setAccount, changeLayout };
}

/** Abre as telas com um serviço controlado, dentro de um `Stack`, como no app. */
export async function renderScreens(
  service: DeckService,
  screens: Record<string, ComponentType>,
  initialUrl: string,
) {
  await renderRouter(
    { _layout: () => <Stack />, ...screens },
    {
      initialUrl,
      wrapper: ({ children }: { children: ReactNode }) => (
        <DeckProvider service={service}>
          <SettingsProvider>{children}</SettingsProvider>
        </DeckProvider>
      ),
    },
  );
}

/** O Jest não calcula layout: informa o tamanho do A10 em paisagem para a grade aparecer. */
export async function layoutPager() {
  await fireEvent(await screen.findByTestId('deck-pager'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 712, height: 240 } },
  });
}

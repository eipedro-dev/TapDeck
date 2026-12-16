import type { Button, ConnectionStatus, Page } from '@tapdeck/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import type { DeckService } from '../src/core/deck-service';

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

/** Serviço controlado pelo teste, sem timers. */
export function makeService(initial: ConnectionStatus, pages: Page[] = [makePage(4, 3)]) {
  let status = initial;
  const listeners = new Set<(status: ConnectionStatus) => void>();
  const service = {
    getStatus: () => status,
    onStatus: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onLayoutChanged: () => () => {},
    connect: jest.fn(),
    disconnect: jest.fn(),
    press: jest.fn(async () => ({ ok: true, durationMs: 1 })),
    getLayout: jest.fn(async () => ({ revision: 1, pages })),
    getServerName: () => 'PC-TESTE',
    scanPairingCode: jest.fn(async () => '123456'),
    pair: jest.fn(async () => {}),
    forget: jest.fn(),
    getImageSource: jest.fn(() => 1),
  } satisfies DeckService;
  const setStatus = (next: ConnectionStatus) => {
    status = next;
    listeners.forEach((listener) => listener(next));
  };
  return { service, setStatus };
}

/** O Jest não calcula layout: informa o tamanho do A10 em paisagem para a grade aparecer. */
export async function layoutPager() {
  await fireEvent(await screen.findByTestId('deck-pager'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 712, height: 240 } },
  });
}

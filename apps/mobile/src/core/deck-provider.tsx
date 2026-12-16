import type { ConnectionStatus, Layout } from '@tapdeck/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { DeckService } from './deck-service';

/** O "deck" do app é o `Layout` do contrato: páginas com seus botões. */
export type Deck = Layout;

export type DeckState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; deck: Deck };

const DeckServiceContext = createContext<DeckService | null>(null);

export function DeckProvider({ service, children }: { service: DeckService; children: ReactNode }) {
  return <DeckServiceContext.Provider value={service}>{children}</DeckServiceContext.Provider>;
}

export function useDeckService(): DeckService {
  const service = useContext(DeckServiceContext);
  if (!service) throw new Error('useDeckService must be used inside DeckProvider');
  return service;
}

export function useConnectionStatus(): ConnectionStatus {
  const service = useDeckService();
  return useSyncExternalStore(service.onStatus, service.getStatus);
}

/** Carrega o deck e recarrega quando o servidor avisa que o layout mudou. */
export function useDeck(): { state: DeckState; reload: () => void } {
  const service = useDeckService();
  const [state, setState] = useState<DeckState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    service.getLayout().then(
      (deck) => active && setState({ status: 'ready', deck }),
      // Falha ao atualizar não apaga o deck que já está na tela.
      () => active && setState((prev) => (prev.status === 'ready' ? prev : { status: 'error' })),
    );
    return () => {
      active = false;
    };
  }, [service, attempt]);

  useEffect(() => service.onLayoutChanged(() => setAttempt((n) => n + 1)), [service]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  return { state, reload };
}

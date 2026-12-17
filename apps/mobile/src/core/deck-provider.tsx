import type { Layout } from '@tapdeck/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type {
  AccountSummary,
  ChosenPc,
  ConnectionIssue,
  ConnectionStatus,
  DeckService,
} from './deck-service';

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

export function useAccount(): AccountSummary | null {
  const service = useDeckService();
  return useSyncExternalStore(service.onChange, service.getAccount);
}

export function useChosenPc(): ChosenPc | null {
  const service = useDeckService();
  return useSyncExternalStore(service.onChange, service.getPc);
}

export function useConnectionStatus(): ConnectionStatus {
  const service = useDeckService();
  return useSyncExternalStore(service.onChange, service.getStatus);
}

export function useActiveToggles(): readonly string[] {
  const service = useDeckService();
  return useSyncExternalStore(service.onChange, service.getActiveToggles);
}

export function useConnectionIssue(): ConnectionIssue | null {
  const service = useDeckService();
  return useSyncExternalStore(service.onChange, service.getIssue);
}

/**
 * Mostra logo o último deck guardado, busca o atual no PC e busca de novo quando ele avisa que
 * algo mudou.
 */
export function useDeck(): { state: DeckState; reload: () => void } {
  const service = useDeckService();
  const [state, setState] = useState<DeckState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void service.getCachedLayout().then((deck) => {
      if (!active || !deck) return;
      setState((prev) => (prev.status === 'ready' ? prev : { status: 'ready', deck }));
    });
    return () => {
      active = false;
    };
  }, [service]);

  useEffect(() => {
    let active = true;
    service.getLayout().then(
      (deck) =>
        active &&
        // A mesma revisão é o mesmo deck: trocar o objeto redesenharia a grade à toa.
        setState((prev) =>
          prev.status === 'ready' && prev.deck.revision === deck.revision
            ? prev
            : { status: 'ready', deck },
        ),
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

import type { Pc } from '@tapdeck/shared';
import { useCallback, useEffect, useState } from 'react';
import { useDeckService } from '../../core/deck-provider';
import { cloudErrorMessage } from '../../i18n/cloud-error-message';
import { strings } from '../../i18n/pt-br';

const WAITING_REFRESH_MS = 4000;

export type PcsState =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; pcs: Pc[] };

/**
 * Os PCs da conta, buscados na nuvem ao abrir a tela e ao pedir de novo. Com `waiting`, ainda não
 * há PC escolhido: a lista se atualiza sozinha, para aparecer o que a pessoa acabou de vincular.
 */
export function usePcs(waiting: boolean): { state: PcsState; reload: () => void } {
  const service = useDeckService();
  const [state, setState] = useState<PcsState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    service.listPcs().then(
      (pcs) => active && setState({ status: 'ready', pcs }),
      (error: unknown) => {
        const message = cloudErrorMessage(error, strings.connection.listError);
        if (active) setState({ status: 'error', message });
      },
    );
    return () => {
      active = false;
    };
  }, [service, attempt]);

  // Conta a partir da última resposta: com internet lenta, um pedido não atropela o outro.
  useEffect(() => {
    if (!waiting || state.status === 'loading') return;
    const timer = setTimeout(() => setAttempt((n) => n + 1), WAITING_REFRESH_MS);
    return () => clearTimeout(timer);
  }, [waiting, state]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  return { state, reload };
}

import { LoginInput } from '@tapdeck/shared';
import { useRef, useState } from 'react';
import { useDeckService } from '../../core/deck-provider';
import { cloudErrorMessage } from '../../i18n/cloud-error-message';
import { strings } from '../../i18n/pt-br';

const text = strings.login;

/**
 * Entra na conta, ou deixa a mensagem de erro pronta para a tela. Quando dá certo, o `_layout` já
 * troca de tela.
 */
export function useLogin() {
  const service = useDeckService();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A câmera lê o mesmo QR várias vezes por segundo, antes de a tela atualizar.
  const inFlight = useRef(false);

  const enter = async (attempt: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await attempt();
    } catch (cause) {
      setError(cloudErrorMessage(cause, text.error));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return {
    busy,
    error,
    clearError: () => setError(null),
    loginWithQr: (content: string) => enter(() => service.loginWithQr(content)),
    login: (email: string, password: string) => {
      const input = LoginInput.safeParse({ email, password });
      if (!input.success) return setError(text.invalid);
      void enter(() => service.login(input.data));
    },
  };
}

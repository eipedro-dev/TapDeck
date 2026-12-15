import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useDeckService } from '../../core/deck-provider';
import { PairingError } from '../../core/deck-service';
import { strings } from '../../i18n/pt-br';

const { errors } = strings.pairing;

/** Pareia e abre o painel, ou deixa a mensagem de erro pronta para a tela. */
export function usePairing() {
  const router = useRouter();
  const service = useDeckService();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A câmera lê o mesmo QR várias vezes por segundo, antes de a tela atualizar.
  const inFlight = useRef(false);

  const pair = async (code: string) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await service.pair(code);
      // Limpa a pilha: "voltar" no painel não deve reabrir o pareamento.
      if (router.canDismiss()) router.dismissAll();
      router.replace('/panel');
    } catch (cause) {
      setError(cause instanceof PairingError ? errors[cause.code] : errors.unknown);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return { busy, error, setError, pair };
}

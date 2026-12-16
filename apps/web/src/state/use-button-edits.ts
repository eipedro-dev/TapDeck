import { useQueryClient } from "@tanstack/react-query";
import type { Button, Layout, UpdateButtonInput } from "@tapdeck/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { KEYS } from "@/api/queries";
import { useServices } from "@/api/services";
import { errorMessage } from "@/lib/error-message";
import { withButtonEdits } from "@/lib/layout-edits";

const SAVE_DELAY_MS = 400;

type Edits = Readonly<Record<string, UpdateButtonInput>>;

/**
 * Edições de botão ainda não salvas. Aparecem na hora, por cima do que veio do servidor, e são
 * enviadas juntas depois de uma pausa: digitar um nome não vira um pedido por letra.
 */
export function useButtonEdits() {
  const { api } = useServices();
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<Edits>({});
  // A fonte é a ref: os timers precisam do valor atual, não do valor de quando foram criados.
  const pending = useRef<Edits>({});
  const timers = useRef(new Map<string, number>());

  const store = useCallback((id: string, updates: UpdateButtonInput | undefined) => {
    const { [id]: _previous, ...others } = pending.current;
    pending.current = updates ? { ...others, [id]: updates } : others;
    setEdits(pending.current);
  }, []);

  const stopTimer = useCallback((id: string) => {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  /** Salva já. `false` se o servidor recusou: o botão volta ao que estava. */
  const flush = useCallback(
    async (id: string): Promise<boolean> => {
      stopTimer(id);
      const sent = pending.current[id];
      if (!sent) return true;
      try {
        const saved: Button = await api.updateButton(id, sent);
        queryClient.setQueryData<Layout>(
          KEYS.layout,
          (layout) => layout && withButtonEdits(layout, { [id]: saved }),
        );
        return true;
      } catch (error) {
        toast.error("A mudança não foi salva", { description: errorMessage(error) });
        return false;
      } finally {
        // Mudou de novo durante o envio? Aí a edição mais nova continua valendo.
        if (pending.current[id] === sent) store(id, undefined);
        void queryClient.invalidateQueries({ queryKey: KEYS.layout });
      }
    },
    [api, queryClient, stopTimer, store],
  );

  const flushAll = useCallback(() => Promise.all(Object.keys(pending.current).map(flush)), [flush]);

  const edit = useCallback(
    (id: string, updates: UpdateButtonInput) => {
      store(id, { ...pending.current[id], ...updates });
      stopTimer(id);
      timers.current.set(
        id,
        window.setTimeout(() => void flush(id), SAVE_DELAY_MS),
      );
    },
    [flush, stopTimer, store],
  );

  /** O botão vai ser excluído: não há mais o que salvar. */
  const discard = useCallback(
    (id: string) => {
      stopTimer(id);
      store(id, undefined);
    },
    [stopTimer, store],
  );

  // Saiu da tela com algo por salvar: envia já, em vez de perder.
  useEffect(() => () => void flushAll(), [flushAll]);

  return { edits, edit, flush, flushAll, discard };
}

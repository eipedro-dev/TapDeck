import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-message";

interface Change<T, R> {
  /** O pedido ao servidor. */
  send: () => Promise<R>;
  /** Como a tela fica enquanto ele não responde. Sem isso, a mudança aparece com a resposta. */
  preview?: (current: T) => T;
}

/**
 * Muda na tela na hora e confirma no servidor. Se ele recusar, a tela volta como estava. As
 * mudanças vão uma por vez, na ordem em que foram feitas.
 */
export function useOptimisticChange<T>(queryKey: string[]) {
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation({
    mutationKey: queryKey,
    scope: { id: queryKey.join() },
    mutationFn: ({ send }: Change<T, unknown>) => send(),
    onMutate: async ({ preview }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<T>(queryKey);
      if (previous && preview) queryClient.setQueryData<T>(queryKey, preview(previous));
      return { previous };
    },
    onError: (error, _change, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
      toast.error("A mudança não foi salva", { description: errorMessage(error) });
    },
    onSettled: async () => {
      // Só a última mudança da fila recarrega: antes disso, a resposta viria sem as seguintes.
      if (queryClient.isMutating({ mutationKey: queryKey }) > 1) return;
      await queryClient.invalidateQueries({ queryKey });
    },
  });

  /** A resposta do servidor, ou `null` se ele recusou. O erro já foi mostrado. */
  return useCallback(
    async <R>(change: Change<T, R>): Promise<{ data: R } | null> => {
      try {
        return { data: (await mutateAsync(change)) as R };
      } catch {
        return null;
      }
    },
    [mutateAsync],
  );
}

export type ChangeRunner<T> = ReturnType<typeof useOptimisticChange<T>>;

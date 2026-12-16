import { useQueryClient } from "@tanstack/react-query";
import type { Account } from "@tapdeck/shared";
import { toast } from "sonner";
import { KEYS } from "@/api/queries";
import { useServices } from "@/api/services";
import { errorMessage } from "@/lib/error-message";

/** Entrar e sair: o que estava carregado é de uma conta só e nunca passa para a próxima. */
export function useSession() {
  const { api } = useServices();
  const queryClient = useQueryClient();

  return {
    enter: (account: Account) => {
      // Antes de a central abrir: nenhuma tela está usando o que vai ser apagado.
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== KEYS.account[0] });
      queryClient.setQueryData(KEYS.account, account);
    },
    leave: async () => {
      try {
        await api.logout();
        queryClient.setQueryData(KEYS.account, null);
      } catch (error) {
        toast.error(errorMessage(error));
      }
    },
  };
}

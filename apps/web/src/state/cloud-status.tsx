import { useQueryClient } from "@tanstack/react-query";
import type { Layout } from "@tapdeck/shared";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { KEYS } from "@/api/queries";
import type { RealtimeStatus } from "@/api/realtime";
import { useServices } from "@/api/services";

const StatusContext = createContext<RealtimeStatus>("connecting");

/** A conexão deste navegador com a nuvem. */
export const useCloudStatus = (): RealtimeStatus => useContext(StatusContext);

/** Mantém a tela igual à nuvem: cada aviso dela recarrega só o que mudou. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { subscribe } = useServices();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RealtimeStatus>("connecting");

  useEffect(() => {
    const reload = (queryKey: string[]) => void queryClient.invalidateQueries({ queryKey });
    return subscribe({
      onStatus: (next) => {
        setStatus(next);
        // Conectou: algo pode ter mudado enquanto não havia conexão. Caiu: a sessão pode ter
        // terminado. Nos dois casos, vale conferir.
        if (next === "connected") void queryClient.invalidateQueries();
        if (next === "offline") reload(KEYS.account);
      },
      onLayoutChanged: (revision) => {
        // Mudança feita aqui e ainda em andamento: o deck já recarrega quando ela terminar.
        if (queryClient.isMutating({ mutationKey: KEYS.layout }) > 0) return;
        const current = queryClient.getQueryData<Layout>(KEYS.layout);
        if (current?.revision !== revision) reload(KEYS.layout);
      },
      onConnectionsChanged: () => {
        reload(KEYS.pcs);
        reload(KEYS.devices);
      },
      onActivity: () => reload(KEYS.activity),
    });
  }, [queryClient, subscribe]);

  return <StatusContext.Provider value={status}>{children}</StatusContext.Provider>;
}

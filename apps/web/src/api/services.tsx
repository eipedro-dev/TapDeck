import { QueryCache, QueryClient, MutationCache } from "@tanstack/react-query";
import type { TapdeckApi, TapdeckAuthApi } from "@tapdeck/shared";
import { createContext, useContext, type ReactNode } from "react";
import { isUnauthorized } from "./api-error";
import { createHttpApi } from "./http-api";
import { createRealtime, type SubscribeRealtime } from "./realtime";
import { createSessionRenewal } from "./session";

/** Tudo o que a web usa da nuvem. Nos testes, entra uma versão em memória. */
export interface Services {
  api: TapdeckApi & TapdeckAuthApi;
  subscribe: SubscribeRealtime;
}

export function createServices(): Services {
  // A mesma troca serve os pedidos e a conexão: duas juntas gastariam o refresh à toa.
  const renew = createSessionRenewal();
  return { api: createHttpApi(renew), subscribe: createRealtime(renew) };
}

export const ACCOUNT_KEY = ["account"];

export function createQueryClient(): QueryClient {
  // Sessão encerrada em qualquer pedido: confere a conta, e a tela de entrada aparece sozinha.
  const onError = (error: Error) => {
    if (isUnauthorized(error)) void client.invalidateQueries({ queryKey: ACCOUNT_KEY });
  };
  const client = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      // A nuvem avisa do que muda. Quem decide tentar de novo são as telas, não cada pedido.
      queries: { retry: false, staleTime: 30_000, networkMode: "always" },
      mutations: { networkMode: "always" },
    },
  });
  return client;
}

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({
  services,
  children,
}: {
  services: Services;
  children: ReactNode;
}) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error("useServices must be used within ServicesProvider");
  return services;
}

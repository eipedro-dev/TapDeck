import { QueryCache, QueryClient, MutationCache } from "@tanstack/react-query";
import type { TapdeckApi, TapdeckAuthApi } from "@tapdeck/shared";
import { createContext, useContext, type ReactNode } from "react";
import { ApiError } from "./api-error";
import { createHttpApi } from "./http-api";
import { subscribeRealtime, type SubscribeRealtime } from "./realtime";

/** Tudo o que a web usa do servidor. Nos testes, entra uma versão em memória. */
export interface Services {
  api: TapdeckApi & TapdeckAuthApi;
  subscribe: SubscribeRealtime;
}

export const createServices = (): Services => ({
  api: createHttpApi(),
  subscribe: subscribeRealtime,
});

export const AUTH_KEY = ["auth"];

export function createQueryClient(): QueryClient {
  // Sessão encerrada em qualquer pedido: confere o estado, e a tela de entrada aparece sozinha.
  const onError = (error: Error) => {
    if (error instanceof ApiError && error.code === "UNAUTHORIZED") {
      void client.invalidateQueries({ queryKey: AUTH_KEY });
    }
  };
  const client = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      // O servidor é local e avisa do que muda: não há por que insistir nem esperar a internet.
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

import { useQuery } from "@tanstack/react-query";
import type { Account } from "@tapdeck/shared";
import { isUnauthorized } from "./api-error";
import { ACCOUNT_KEY, useServices } from "./services";

export const KEYS = {
  account: ACCOUNT_KEY,
  layout: ["layout"],
  library: ["library"],
  devices: ["devices"],
  pcs: ["pcs"],
  activity: ["activity"],
  invites: ["invites"],
};

const ACTIVITY_LIMIT = 8;

/** A conta aberta neste navegador; `null` se ninguém entrou. */
export function useAccount() {
  const { api } = useServices();
  return useQuery({
    queryKey: KEYS.account,
    queryFn: async (): Promise<Account | null> => {
      try {
        return await api.getAccount();
      } catch (error) {
        if (isUnauthorized(error)) return null;
        throw error;
      }
    },
  });
}

export function useLayout() {
  const { api } = useServices();
  return useQuery({ queryKey: KEYS.layout, queryFn: () => api.getLayout() });
}

export function useLibrary() {
  const { api } = useServices();
  return useQuery({ queryKey: KEYS.library, queryFn: () => api.listLibrary() });
}

export function useDevices() {
  const { api } = useServices();
  return useQuery({ queryKey: KEYS.devices, queryFn: () => api.listDevices() });
}

export function usePcs() {
  const { api } = useServices();
  return useQuery({ queryKey: KEYS.pcs, queryFn: () => api.listPcs() });
}

/** Os toques mais recentes. */
export function useActivity() {
  const { api } = useServices();
  return useQuery({
    queryKey: KEYS.activity,
    queryFn: async () => (await api.listActivity({ limit: ACTIVITY_LIMIT })).items,
  });
}

export function useInvites() {
  const { api } = useServices();
  return useQuery({ queryKey: KEYS.invites, queryFn: () => api.listInvites() });
}

import { useQuery } from "@tanstack/react-query";
import { AUTH_KEY, useServices } from "./services";

export const KEYS = {
  auth: AUTH_KEY,
  layout: ["layout"],
  library: ["library"],
  devices: ["devices"],
  activity: ["activity"],
  serverInfo: ["server-info"],
};

const ACTIVITY_LIMIT = 8;

export function useAuthState() {
  const { api } = useServices();
  return useQuery({ queryKey: KEYS.auth, queryFn: () => api.getState() });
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

/** Os toques mais recentes. */
export function useActivity() {
  const { api } = useServices();
  return useQuery({
    queryKey: KEYS.activity,
    queryFn: async () => (await api.listActivity({ limit: ACTIVITY_LIMIT })).items,
  });
}

export function useServerInfo() {
  const { api } = useServices();
  return useQuery({ queryKey: KEYS.serverInfo, queryFn: () => api.getServerInfo() });
}

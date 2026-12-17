import type { Device, Pc } from "@tapdeck/shared";
import { toast } from "sonner";
import { KEYS } from "@/api/queries";
import { useServices } from "@/api/services";
import { strings } from "@/i18n/pt-br-screens";
import { useOptimisticChange } from "./use-optimistic-change";

const renamed = <T extends { id: string }>(all: T[], id: string, name: string): T[] =>
  all.map((item) => (item.id === id ? { ...item, name } : item));
const without = <T extends { id: string }>(all: T[], id: string): T[] =>
  all.filter((item) => item.id !== id);

/** Renomear e remover os PCs e os celulares da conta. */
export function useConnectionActions() {
  const { api } = useServices();
  const changePcs = useOptimisticChange<Pc[]>(KEYS.pcs);
  const changeDevices = useOptimisticChange<Device[]>(KEYS.devices);

  return {
    renamePc: async ({ id }: Pc, name: string) => {
      const done = await changePcs({
        send: () => api.renamePc(id, name),
        preview: (pcs) => renamed(pcs, id, name),
      });
      if (done) toast.success(strings.pcs.renamed);
    },
    unlinkPc: async ({ id, name }: Pc) => {
      const done = await changePcs({
        send: () => api.unlinkPc(id),
        preview: (pcs) => without(pcs, id),
      });
      if (done) toast.success(strings.pcs.removed(name));
    },
    renameDevice: async ({ id }: Device, name: string) => {
      const done = await changeDevices({
        send: () => api.renameDevice(id, name),
        preview: (devices) => renamed(devices, id, name),
      });
      if (done) toast.success(strings.devices.renamed);
    },
    removeDevice: async ({ id, name }: Device) => {
      const done = await changeDevices({
        send: () => api.revokeDevice(id),
        preview: (devices) => without(devices, id),
      });
      if (done) toast.success(strings.devices.removed(name));
    },
  };
}

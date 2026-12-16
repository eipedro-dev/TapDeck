import type { Device } from "@tapdeck/shared";
import { useDevices } from "@/api/queries";

const lastSeen = (device: Device): number => device.lastSeenAt ?? device.createdAt;

/** O aparelho em destaque: um conectado ou, sem nenhum, o último que esteve aqui. */
export function useMainDevice(): Device | undefined {
  const { data: devices = [] } = useDevices();
  return (
    devices.find((device) => device.online) ??
    [...devices].sort((a, b) => lastSeen(b) - lastSeen(a))[0]
  );
}

import type { Device, Pc } from "@tapdeck/shared";
import { useDevices, usePcs } from "@/api/queries";

type Connection = Pick<Device, "online" | "lastSeenAt" | "createdAt">;

const lastSeen = ({ lastSeenAt, createdAt }: Connection): number => lastSeenAt ?? createdAt;

/** O que está conectado ou, sem nenhum, o último que esteve aqui. */
const mainOf = <T extends Connection>(all: readonly T[] = []): T | undefined =>
  all.find(({ online }) => online) ?? [...all].sort((a, b) => lastSeen(b) - lastSeen(a))[0];

/** O PC e o celular em destaque no menu, no topo e na visão geral. */
export function useMainConnections(): { pc: Pc | undefined; device: Device | undefined } {
  return { pc: mainOf(usePcs().data), device: mainOf(useDevices().data) };
}

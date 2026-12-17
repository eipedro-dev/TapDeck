import { networkInterfaces } from 'node:os';
import { isPrivateAddress } from '../common/private-network';
import type { AppConfig } from '../config/config';

// Redes de máquinas virtuais, contêineres e VPNs: o celular não as alcança.
const VIRTUAL =
  /vEthernet|WSL|Docker|Hyper-V|VirtualBox|VMware|Tailscale|ZeroTier|^(br-|veth)/i;

/** IPs da rede local que o celular pode alcançar, na ordem do sistema. */
export function lanAddresses(interfaces = networkInterfaces()): string[] {
  return Object.entries(interfaces)
    .filter(([name]) => !VIRTUAL.test(name))
    .flatMap(([, addresses]) => addresses ?? [])
    .filter(
      ({ family, internal, address }) =>
        family === 'IPv4' && !internal && isPrivateAddress(address),
    )
    .map(({ address }) => address);
}

/** Endereços deste PC para o celular. O primeiro vai no QR. */
export const announcedHosts = ({ host }: Pick<AppConfig, 'host'>): string[] =>
  host ? [host] : lanAddresses();

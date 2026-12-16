import { HandshakeAuth, PairingClaimResult, PairingPayload } from '@tapdeck/shared';
import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';

const KEY = 'tapdeck.server';

const PairedServer = z.object({
  host: PairingPayload.shape.host,
  port: PairingPayload.shape.port,
  token: HandshakeAuth.shape.token,
  name: PairingClaimResult.shape.serverName,
});
export type PairedServer = z.infer<typeof PairedServer>;

/** PC pareado, guardado no cofre do Android por causa do token. */
export function loadPairedServer(): PairedServer | null {
  try {
    const saved = SecureStore.getItem(KEY);
    return saved === null ? null : PairedServer.parse(JSON.parse(saved));
  } catch {
    // Cofre ilegível (backup restaurado, por exemplo): basta parear de novo.
    return null;
  }
}

export function savePairedServer(server: PairedServer): void {
  SecureStore.setItem(KEY, JSON.stringify(server));
}

export function clearPairedServer(): void {
  SecureStore.deleteItemAsync(KEY).catch(() => {});
}

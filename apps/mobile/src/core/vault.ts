import { AccountSchema, MobileSession, PcSchema } from '@tapdeck/shared';
import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';

/** Guarda um valor no cofre do Android. Ao abrir, confere se ele ainda tem o formato esperado. */
function createVaultItem<T>(key: string, schema: z.ZodType<T>) {
  return {
    load(): T | null {
      try {
        const saved = SecureStore.getItem(key);
        return saved === null ? null : schema.parse(JSON.parse(saved));
      } catch {
        // Cofre ilegível (backup restaurado, por exemplo): basta entrar de novo.
        return null;
      }
    },
    save(value: T | null): void {
      if (value === null) SecureStore.deleteItemAsync(key).catch(() => {});
      else SecureStore.setItem(key, JSON.stringify(value));
    },
  };
}

const SavedSession = z.object({
  account: AccountSchema.pick({ name: true, email: true }),
  refreshToken: MobileSession.shape.refreshToken,
  /** Só vale para os PCs da conta, pelo Wi-Fi. */
  deviceToken: MobileSession.shape.device.shape.token,
});
export type SavedSession = z.infer<typeof SavedSession>;

/** PC escolhido e o último endereço dele. */
const SavedPc = z.object({
  id: PcSchema.shape.id,
  name: PcSchema.shape.name,
  host: PcSchema.shape.host.unwrap(),
  port: PcSchema.shape.port.unwrap(),
});
export type SavedPc = z.infer<typeof SavedPc>;

export const savedSession = createVaultItem('tapdeck.session', SavedSession);
export const savedPc = createVaultItem('tapdeck.pc', SavedPc);

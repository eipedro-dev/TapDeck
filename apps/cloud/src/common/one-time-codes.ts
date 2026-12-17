import { createSecret, hashSecret } from '@tapdeck/server-common';

const CODE_BYTES = 16;

/**
 * Códigos de uso único que valem poucos minutos. Só em memória: reiniciar a nuvem deve mesmo
 * invalidá-los. Guarda o hash, nunca o código.
 */
export class OneTimeCodes<T> {
  private readonly codes = new Map<string, { value: T; expiresAt: number }>();

  constructor(private readonly ttlMs: number) {}

  create(value: T): { code: string; expiresAt: number } {
    const now = Date.now();
    for (const [key, { expiresAt }] of this.codes) {
      if (expiresAt <= now) this.codes.delete(key);
    }
    const code = createSecret(CODE_BYTES);
    const expiresAt = now + this.ttlMs;
    this.codes.set(hashSecret(code), { value, expiresAt });
    return { code, expiresAt };
  }

  /** Entrega o valor uma única vez. */
  take(code: string): T | undefined {
    const key = hashSecret(code);
    const found = this.codes.get(key);
    this.codes.delete(key);
    return found && found.expiresAt > Date.now() ? found.value : undefined;
  }
}

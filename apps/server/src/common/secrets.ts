import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** Segredo aleatório em base64url. */
export const createSecret = (bytes: number): string =>
  randomBytes(bytes).toString('base64url');

/** SHA-256 basta aqui: os segredos são aleatórios e longos, não senhas. */
export const hashSecret = (secret: string): string =>
  createHash('sha256').update(secret).digest('hex');

/** Compara o segredo com um hash em tempo constante. */
export const matchesHash = (secret: string, hash: string): boolean =>
  timingSafeEqual(Buffer.from(hashSecret(secret)), Buffer.from(hash));

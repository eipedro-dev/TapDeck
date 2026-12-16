import { createSecret } from '@tapdeck/server-common';
import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';

// Mínimo recomendado pela OWASP para Argon2id: 19 MiB de memória e 2 passadas.
const COST = { memory: 19_456, passes: 2, parallelism: 1 };
const HASH_BYTES = 32;

interface Parameters {
  memory: number;
  passes: number;
  parallelism: number;
  salt: Buffer;
  length: number;
}

const derive = (
  password: string,
  { memory, passes, parallelism, salt, length }: Parameters,
) =>
  new Promise<Buffer>((resolve, reject) => {
    argon2(
      'argon2id',
      {
        message: password,
        nonce: salt,
        memory,
        passes,
        parallelism,
        tagLength: length,
      },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });

const encode = (bytes: Buffer) => bytes.toString('base64').replace(/=+$/, '');

/** Formato padrão (`$argon2id$v=19$m=...`): os custos vão junto, e subir depois não quebra nada. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, { ...COST, salt, length: HASH_BYTES });
  const { memory, passes, parallelism } = COST;
  return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${encode(salt)}$${encode(key)}`;
}

const FORMAT =
  /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([\w+/]+)\$([\w+/]+)$/;

export async function matchesPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [, memory, passes, parallelism, salt, hash] = FORMAT.exec(stored) ?? [];
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = await derive(password, {
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
    salt: Buffer.from(salt, 'base64'),
    length: expected.length,
  });
  return timingSafeEqual(expected, actual);
}

let nobody: Promise<string> | undefined;

/**
 * Gasta o mesmo tempo de uma conferência de verdade. Sem isto, a resposta rápida mostraria que o
 * e-mail não tem conta.
 */
export async function pretendToMatch(password: string): Promise<false> {
  nobody ??= hashPassword(createSecret(16));
  await matchesPassword(password, await nobody);
  return false;
}

import { expect, it } from 'vitest';
import { createSecret, hashSecret, matchesHash } from '../src';

it('creates secrets that never repeat and fit in a URL', () => {
  const secrets = Array.from({ length: 100 }, () => createSecret(32));

  expect(new Set(secrets).size).toBe(100);
  for (const secret of secrets) expect(secret).toMatch(/^[\w-]{43}$/);
});

it('recognizes a secret by its hash only', () => {
  const secret = createSecret(16);
  const hash = hashSecret(secret);

  expect(hash).not.toContain(secret);
  expect(matchesHash(secret, hash)).toBe(true);
  expect(matchesHash(`${secret}x`, hash)).toBe(false);
});

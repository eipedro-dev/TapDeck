import { hashPassword, matchesPassword, pretendToMatch } from './password';

const PASSWORD = 'uma frase bem comprida';

it('stores an Argon2id hash with its costs, never the password', async () => {
  const stored = await hashPassword(PASSWORD);

  expect(stored).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  expect(stored).not.toContain(PASSWORD);
});

it('gives each account its own hash, even with the same password', async () => {
  const hashes = await Promise.all([
    hashPassword(PASSWORD),
    hashPassword(PASSWORD),
  ]);

  expect(new Set(hashes).size).toBe(2);
});

it('accepts only the right password', async () => {
  const stored = await hashPassword(PASSWORD);

  expect(await matchesPassword(PASSWORD, stored)).toBe(true);
  expect(await matchesPassword(`${PASSWORD} `, stored)).toBe(false);
});

it('reads hashes made elsewhere and with other costs', async () => {
  // Vetor de teste da implementação de referência do Argon2, com 64 MiB.
  const stored =
    '$argon2id$v=19$m=65536,t=2,p=1$c29tZXNhbHQ$CTFhFdXPJO1aFaMaO6Mm5c8y7cJHAph8ArZWb2GRPPc';

  expect(await matchesPassword('password', stored)).toBe(true);
  expect(await matchesPassword('Password', stored)).toBe(false);
});

it('refuses a hash it cannot read', async () => {
  expect(await matchesPassword('', '')).toBe(false);
  expect(await matchesPassword(PASSWORD, PASSWORD)).toBe(false);
});

it('never matches for an unknown e-mail', async () => {
  expect(await pretendToMatch(PASSWORD)).toBe(false);
});

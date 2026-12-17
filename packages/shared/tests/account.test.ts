import { describe, expect, it } from 'vitest';
import {
  buildCloudLink,
  buildLoginQr,
  DeckBackup,
  DEFAULT_LAYOUT,
  LIBRARY,
  LoginInput,
  parseLoginQr,
  PcActivity,
  PcLinkCode,
  PcState,
  readCloudLink,
  SignupInput,
} from '../src';

const CODE = 'aB3_-'.repeat(5);

describe('account inputs', () => {
  const signup = {
    invite: CODE,
    name: ' Ana ',
    email: ' Ana@Example.com ',
    password: 'frase longa o bastante',
  };

  it('normalizes the name and the e-mail, never the password', () => {
    expect(SignupInput.parse({ ...signup, password: ' Espaços contam ' })).toEqual({
      invite: CODE,
      name: 'Ana',
      email: 'ana@example.com',
      password: ' Espaços contam ',
    });
  });

  it.each([
    ['a short password', { password: '123456789' }],
    ['a huge password', { password: 'x'.repeat(129) }],
    ['an invalid e-mail', { email: 'ana@' }],
    ['an empty name', { name: '  ' }],
    ['a broken invite', { invite: 'has spaces in the middle' }],
  ])('refuses %s', (_, change) => {
    expect(SignupInput.safeParse({ ...signup, ...change }).success).toBe(false);
  });

  it('treats a short password at login as just a wrong one', () => {
    expect(LoginInput.safeParse({ email: 'ana@example.com', password: 'x' }).success).toBe(true);
  });
});

describe('links with a code', () => {
  it('keeps the code after the #, which never reaches the server', () => {
    const link = buildCloudLink('https://tapdeck.example', 'invite', CODE);
    expect(link).toBe(`https://tapdeck.example/cadastro#convite=${CODE}`);

    const [sent, hash] = link.split('#');
    expect(sent).toBe('https://tapdeck.example/cadastro');
    expect(readCloudLink('invite', `#${hash}`)).toBe(CODE);
  });

  it('reads the PC code however it was typed', () => {
    expect(readCloudLink('pcLink', '#codigo=abcd-2345')).toBe('ABCD-2345');
    expect(PcLinkCode.safeParse('ABCD-O0I1').success).toBe(false);
  });

  it('ignores a link without a valid code', () => {
    for (const hash of ['', '#convite=', '#convite=curto', '#outro=x', `#codigo=${CODE}`]) {
      expect(readCloudLink('invite', hash), hash).toBeNull();
    }
  });
});

describe('login QR', () => {
  it('round-trips the code and nothing else', () => {
    expect(buildLoginQr(CODE)).toBe(`tapdeck://login?code=${CODE}`);
    expect(parseLoginQr(buildLoginQr(CODE))).toBe(CODE);
  });

  it('refuses other QRs, even when they carry an address', () => {
    for (const text of [
      '',
      'https://evil.example',
      'tapdeck://pair?host=192.168.0.9&port=3737&code=x',
      `tapdeck://login?code=${CODE}&server=https://evil.example`,
    ]) {
      expect(parseLoginQr(text), text).toBeNull();
    }
  });
});

describe('what goes between the cloud and the PC', () => {
  it('accepts the state with the deck and the hash of each phone', () => {
    const state = {
      pcId: 'pc',
      pcName: 'Sala',
      accountName: 'Ana',
      layout: DEFAULT_LAYOUT,
      devices: [{ id: 'a10', name: 'Galaxy A10', tokenHash: 'a'.repeat(64) }],
    };
    expect(PcState.safeParse(state).success).toBe(true);
    expect(
      PcState.safeParse({ ...state, devices: [{ id: 'a10', name: 'A10', tokenHash: 'token' }] })
        .success,
    ).toBe(false);
  });

  it('only reports known kinds of action', () => {
    const entry = {
      id: '3f0e6f0e-7b8e-4c59-9a39-6b9b7a1f7a10',
      deviceId: 'a10',
      buttonId: 'b1',
      buttonLabel: 'Volume +',
      actionType: 'media',
      ok: true,
      errorCode: null,
      durationMs: 4,
      at: 1,
    };
    expect(PcActivity.safeParse(entry).success).toBe(true);
    expect(PcActivity.safeParse({ ...entry, actionType: 'command' }).success).toBe(false);
  });
});

describe('deck backup', () => {
  const backup = {
    version: 2,
    pages: DEFAULT_LAYOUT.pages,
    customButtons: LIBRARY.slice(0, 1).map((item) => ({ ...item, custom: true })),
    favorites: ['spotify'],
  };

  it('reads the file exported by the web', () => {
    expect(DeckBackup.safeParse(backup).success).toBe(true);
  });

  it.each([
    ['another version', { version: 1 }],
    ['no page', { pages: [] }],
    ['too many pages', { pages: Array.from({ length: 51 }, () => backup.pages[0]) }],
  ])('refuses %s', (_, change) => {
    expect(DeckBackup.safeParse({ ...backup, ...change }).success).toBe(false);
  });
});

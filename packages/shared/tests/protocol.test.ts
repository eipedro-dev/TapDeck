import { describe, expect, it } from 'vitest';
import {
  ApiErrorBody,
  ButtonPressPayload,
  HandshakeAuth,
  PROTOCOL_VERSION,
  buildPairingUrl,
  isProtocolCompatible,
  parsePairingUrl,
} from '../src';

const CODE = 'a'.repeat(22);

describe('pairing URL', () => {
  it('round-trips build → parse', () => {
    const url = buildPairingUrl({ host: '192.168.0.10', port: 3737, code: CODE });
    expect(url).toBe(
      `tapdeck://pair?host=192.168.0.10&port=3737&code=${CODE}&v=${PROTOCOL_VERSION}`,
    );
    expect(parsePairingUrl(url)).toEqual({
      host: '192.168.0.10',
      port: 3737,
      code: CODE,
      version: PROTOCOL_VERSION,
    });
  });

  it('returns null for invalid input', () => {
    expect(parsePairingUrl('https://evil.example/pair?host=a&port=1&code=x&v=1')).toBeNull();
    expect(parsePairingUrl('tapdeck://pair?host=192.168.0.10')).toBeNull();
    expect(parsePairingUrl(`tapdeck://pair?host=h&port=99999&code=${CODE}&v=1`)).toBeNull();
    expect(parsePairingUrl(`tapdeck://pair?host=h&port=80&code=short&v=1`)).toBeNull();
    expect(parsePairingUrl(`tapdeck://pair?host=%E0%A4%A&port=80&code=${CODE}&v=1`)).toBeNull();
    expect(parsePairingUrl('')).toBeNull();
  });
});

describe('protocol payloads', () => {
  it('validates the handshake', () => {
    const token = 'x'.repeat(43);
    expect(HandshakeAuth.safeParse({ token, protocolVersion: PROTOCOL_VERSION }).success).toBe(
      true,
    );
    expect(HandshakeAuth.safeParse({ token: 'short', protocolVersion: 1 }).success).toBe(false);
  });

  it('checks protocol compatibility', () => {
    expect(isProtocolCompatible(PROTOCOL_VERSION)).toBe(true);
    expect(isProtocolCompatible(PROTOCOL_VERSION + 1)).toBe(false);
  });

  it('validates button:press payloads (clients send only ids)', () => {
    expect(
      ButtonPressPayload.safeParse({ requestId: 'req-12345678', buttonId: 'b1' }).success,
    ).toBe(true);
    expect(ButtonPressPayload.safeParse({ requestId: 'x', buttonId: 'b1' }).success).toBe(false);
  });

  it('validates the error body with stable codes', () => {
    expect(ApiErrorBody.safeParse({ code: 'PAIRING_EXPIRED', message: 'expired' }).success).toBe(
      true,
    );
    expect(ApiErrorBody.safeParse({ code: 'NOPE', message: 'x' }).success).toBe(false);
  });
});

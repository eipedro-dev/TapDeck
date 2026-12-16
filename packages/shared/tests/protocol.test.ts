import { describe, expect, it } from 'vitest';
import {
  ApiErrorBody,
  ButtonPressPayload,
  HandshakeAuth,
  PROTOCOL_VERSION,
  isProtocolCompatible,
} from '../src';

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

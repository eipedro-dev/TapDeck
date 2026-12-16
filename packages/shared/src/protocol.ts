import { z } from 'zod';
import { ErrorCode } from './errors';
import { Id } from './layout';

/**
 * Versão da conversa entre o celular e o PC.
 * 2: o celular entra com o token da conta, e o PC diz qual PC é (`pcId`).
 */
export const PROTOCOL_VERSION = 2;

export const NAMESPACES = {
  /** Celular → PC, pelo Wi-Fi. */
  device: '/device',
  /** Navegador → nuvem. */
  web: '/web',
  /** PC → nuvem. */
  pc: '/pc',
} as const;

export const EVENTS = {
  buttonPress: 'button:press',
  layoutChanged: 'layout:changed',
  devicePresence: 'device:presence',
  activityNew: 'activity:new',
  serverHello: 'server:hello',
  pcPresence: 'pc:presence',
  /**
   * O único aviso da nuvem para o PC: "há novidade, busque de novo". Não leva dados nem comandos, e
   * a nuvem não tem como mandar o PC executar nada. A web recebe o mesmo aviso quando um PC ou
   * celular entra, sai ou muda de nome.
   */
  syncChanged: 'sync:changed',
  pcStatus: 'pc:status',
  pcDevices: 'pc:devices',
} as const;

export const PAIRING_TTL_MS = 120_000;
export const REQUEST_ID_TTL_MS = 10_000;
export const BUTTON_COOLDOWN_MS = 150;

export const HandshakeAuth = z.object({
  token: z.string().min(32).max(128),
  protocolVersion: z.number().int().min(1),
});
export type HandshakeAuth = z.infer<typeof HandshakeAuth>;

export const ButtonPressPayload = z.object({
  requestId: z.string().min(8).max(64),
  buttonId: Id,
});
export type ButtonPressPayload = z.infer<typeof ButtonPressPayload>;

export const ButtonPressResult = z.object({
  ok: z.boolean(),
  errorCode: ErrorCode.optional(),
  durationMs: z.number().min(0),
});
export type ButtonPressResult = z.infer<typeof ButtonPressResult>;

export const LayoutChanged = z.object({ revision: z.number().int().min(0) });
export type LayoutChanged = z.infer<typeof LayoutChanged>;

export const DevicePresence = z.object({
  deviceId: Id,
  online: z.boolean(),
  lastSeenAt: z.number().int().nullable(),
});
export type DevicePresence = z.infer<typeof DevicePresence>;

export const PcPresence = z.object({
  pcId: Id,
  online: z.boolean(),
  lastSeenAt: z.number().int().nullable(),
});
export type PcPresence = z.infer<typeof PcPresence>;

export const ServerHello = z.object({
  /** O celular confere se chegou ao PC certo: o endereço pode ter passado para outro. */
  pcId: Id,
  serverName: z.string().max(64),
  protocolVersion: z.number().int(),
  revision: z.number().int().min(0),
});
export type ServerHello = z.infer<typeof ServerHello>;

export function isProtocolCompatible(clientVersion: number): boolean {
  return clientVersion === PROTOCOL_VERSION;
}

// ---------- QR de pareamento: tapdeck://pair?host=...&port=...&code=...&v=1 ----------

export const PairingPayload = z.object({
  host: z.string().min(1).max(255),
  port: z.number().int().min(1).max(65535),
  code: z.string().min(16).max(128),
  version: z.number().int().min(1),
});
export type PairingPayload = z.infer<typeof PairingPayload>;

const PAIRING_PREFIX = 'tapdeck://pair?';

export function buildPairingUrl(payload: Omit<PairingPayload, 'version'> & { version?: number }) {
  const { host, port, code, version = PROTOCOL_VERSION } = payload;
  const query = [
    `host=${encodeURIComponent(host)}`,
    `port=${port}`,
    `code=${encodeURIComponent(code)}`,
    `v=${version}`,
  ].join('&');
  return `${PAIRING_PREFIX}${query}`;
}

/** Parser manual (sem `new URL`: o Hermes tem suporte parcial). Retorna `null` se inválido. */
export function parsePairingUrl(input: string): PairingPayload | null {
  if (!input.startsWith(PAIRING_PREFIX)) return null;
  const params: Record<string, string> = {};
  for (const pair of input.slice(PAIRING_PREFIX.length).split('&')) {
    const [rawKey, rawValue = ''] = pair.split('=');
    if (!rawKey) continue;
    try {
      params[decodeURIComponent(rawKey)] = decodeURIComponent(rawValue);
    } catch {
      return null;
    }
  }
  const parsed = PairingPayload.safeParse({
    host: params.host,
    port: Number(params.port),
    code: params.code,
    version: Number(params.v),
  });
  return parsed.success ? parsed.data : null;
}

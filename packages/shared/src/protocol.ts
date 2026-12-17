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
  /** O que está ligado no PC: som mudo, microfone mutado, gravação... */
  togglesChanged: 'toggles:changed',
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

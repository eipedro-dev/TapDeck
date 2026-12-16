import { z } from 'zod';
import { ActionSchema, type ActionType } from './actions';
import { ErrorCode } from './errors';
import { Id, LayoutSchema } from './layout';
import { HandshakeAuth } from './protocol';

/** Versão da conversa entre a nuvem e o programa do PC. */
export const PC_PROTOCOL_VERSION = 1;
export const PC_LINK_TTL_MS = 10 * 60_000;
export const PC_LINK_POLL_MS = 3_000;

// Sem 0/O, 1/I/L: o código é lido em uma janela e conferido em outra.
export const PC_LINK_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** `ABCD-2345`. */
export const PcLinkCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(new RegExp(`^[${PC_LINK_ALPHABET}]{4}-[${PC_LINK_ALPHABET}]{4}$`));

export const PcName = z.string().trim().min(1).max(64);

// ---------- Vínculo: o PC pede um código, a pessoa aprova na web ----------

export const StartPcLinkInput = z.object({ name: PcName });
export type StartPcLinkInput = z.infer<typeof StartPcLinkInput>;

export const StartedPcLink = z.object({
  /** Mostrado no PC e conferido na web. */
  code: PcLinkCode,
  /** Fica só no PC: é com ele que o PC busca o resultado. */
  secret: z.string().min(32).max(128),
  expiresAt: z.number().int(),
});
export type StartedPcLink = z.infer<typeof StartedPcLink>;

export const ClaimPcLinkInput = StartedPcLink.pick({ secret: true });
export type ClaimPcLinkInput = z.infer<typeof ClaimPcLinkInput>;

export const PcLinkResult = z.discriminatedUnion('status', [
  z.object({ status: z.literal('pending') }),
  z.object({
    status: z.literal('linked'),
    pcId: Id,
    /** Entregue uma única vez. Identifica este PC para a nuvem. */
    token: HandshakeAuth.shape.token,
    accountName: z.string(),
  }),
]);
export type PcLinkResult = z.infer<typeof PcLinkResult>;

export const PcLinkCodeInput = z.object({ code: PcLinkCode });
export type PcLinkCodeInput = z.infer<typeof PcLinkCodeInput>;

/** O que a web mostra para a pessoa conferir antes de aprovar. */
export const PendingPcLink = z.object({ name: PcName, expiresAt: z.number().int() });
export type PendingPcLink = z.infer<typeof PendingPcLink>;

// ---------- PC da conta ----------

export const PcSchema = z.object({
  id: Id,
  name: PcName,
  online: z.boolean(),
  /** Endereço na rede local, para o celular conectar; `null` até o PC informar. */
  host: z.string().nullable(),
  port: z.number().int().nullable(),
  version: z.string().nullable(),
  createdAt: z.number().int(),
  lastSeenAt: z.number().int().nullable(),
});
export type Pc = z.infer<typeof PcSchema>;

export const RenamePcInput = z.object({ name: PcName });
export type RenamePcInput = z.infer<typeof RenamePcInput>;

// ---------- O que o PC copia da nuvem ----------

/** Celular autorizado. O PC recebe só o hash do token. */
export const AuthorizedDevice = z.object({
  id: Id,
  name: z.string().min(1).max(64),
  tokenHash: z.string().regex(/^[0-9a-f]{64}$/),
});
export type AuthorizedDevice = z.infer<typeof AuthorizedDevice>;

export const PcState = z.object({
  pcId: Id,
  pcName: PcName,
  accountName: z.string(),
  layout: LayoutSchema,
  devices: z.array(AuthorizedDevice),
});
export type PcState = z.infer<typeof PcState>;

// ---------- O que o PC conta para a nuvem ----------

export const PcStatus = z.object({
  host: z.ipv4().nullable(),
  port: z.number().int().min(1).max(65535),
  version: z.string().max(32),
});
export type PcStatus = z.infer<typeof PcStatus>;

/** Celulares conectados a este PC agora. */
export const PcConnectedDevices = z.object({ deviceIds: z.array(Id).max(100) });
export type PcConnectedDevices = z.infer<typeof PcConnectedDevices>;

const ACTION_TYPES = ActionSchema.options.map((option) => option.shape.type.value) as [
  ActionType,
  ...ActionType[],
];

/** Um toque, sem o conteúdo da ação. */
export const PcActivity = z.object({
  /** Gerado no PC: enviar de novo depois de uma queda não repete a linha. */
  id: z.uuid(),
  deviceId: Id,
  buttonId: Id,
  buttonLabel: z.string().min(1).max(24),
  actionType: z.enum(ACTION_TYPES),
  ok: z.boolean(),
  errorCode: ErrorCode.nullable(),
  durationMs: z.number().int().min(0),
  at: z.number().int().min(0),
});
export type PcActivity = z.infer<typeof PcActivity>;

export const PC_ACTIVITY_BATCH = 100;
export const PcActivityInput = z.object({
  entries: z.array(PcActivity).min(1).max(PC_ACTIVITY_BATCH),
});
export type PcActivityInput = z.infer<typeof PcActivityInput>;

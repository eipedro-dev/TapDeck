import { z } from 'zod';
import type {
  Account,
  ChangePasswordInput,
  CreatedInvite,
  ForgotPasswordInput,
  Invite,
  LoginInput,
  ResetPasswordInput,
  SignupInput,
} from './account';
import type { DeckBackup } from './backup';
import type { DeviceLogin } from './cloud-links';
import { ErrorCode } from './errors';
import {
  ButtonBase,
  GRID_LIMITS,
  Id,
  PageBase,
  type Button,
  type Layout,
  type Page,
} from './layout';
import type { CreateLibraryItemInput, LibraryItem, UpdateLibraryItemInput } from './library';
import type { Pc, PendingPcLink } from './pc-link';
import { HandshakeAuth, PairingPayload, type ButtonPressResult } from './protocol';

// ---------- DTOs de entrada ----------

export const CreatePageInput = z.object({
  name: PageBase.shape.name,
  rows: PageBase.shape.rows.default(GRID_LIMITS.defaultRows),
  cols: PageBase.shape.cols.default(GRID_LIMITS.defaultCols),
  /** Duplica esta página: a grade e os botões vêm dela. */
  copyFrom: Id.optional(),
});
export type CreatePageInput = z.input<typeof CreatePageInput>;

export const UpdatePageInput = PageBase.pick({ name: true, rows: true, cols: true }).partial();
export type UpdatePageInput = z.infer<typeof UpdatePageInput>;

export const ReorderPagesInput = z.object({ ids: z.array(Id).min(1) });
export type ReorderPagesInput = z.infer<typeof ReorderPagesInput>;

export const CreateButtonInput = ButtonBase.omit({ id: true, pageId: true });
export type CreateButtonInput = z.infer<typeof CreateButtonInput>;

export const UpdateButtonInput = ButtonBase.pick({
  label: true,
  icon: true,
  color: true,
  gradient: true,
  labelColor: true,
  action: true,
}).partial();
export type UpdateButtonInput = z.infer<typeof UpdateButtonInput>;

export const MoveButtonInput = z.object({
  pageId: Id,
  row: z.number().int().min(0),
  col: z.number().int().min(0),
});
export type MoveButtonInput = z.infer<typeof MoveButtonInput>;

export const PinInput = z.object({ pin: z.string().regex(/^\d{6,12}$/) });
export type PinInput = z.infer<typeof PinInput>;

export const ChangePinInput = z.object({
  currentPin: PinInput.shape.pin,
  newPin: PinInput.shape.pin,
});
export type ChangePinInput = z.infer<typeof ChangePinInput>;

export const RenameDeviceInput = z.object({ name: z.string().trim().min(1).max(64) });
export type RenameDeviceInput = z.infer<typeof RenameDeviceInput>;

export const ActivityQuery = z.object({
  cursor: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ActivityQuery = z.input<typeof ActivityQuery>;

/** Troca o código do QR por um token. É a única rota aberta a um aparelho não pareado. */
export const PairingClaimInput = z.object({
  code: PairingPayload.shape.code,
  deviceName: z.string().trim().min(1).max(64),
});
export type PairingClaimInput = z.infer<typeof PairingClaimInput>;

// ---------- DTOs de saída ----------

export const PairingClaimResult = z.object({
  deviceId: Id,
  /** Entregue uma única vez: o servidor guarda só o hash. */
  token: HandshakeAuth.shape.token,
  serverName: z.string().min(1).max(64),
});
export type PairingClaimResult = z.infer<typeof PairingClaimResult>;

export const DeviceSchema = z.object({
  id: Id,
  name: z.string().min(1).max(64),
  createdAt: z.number().int(),
  lastSeenAt: z.number().int().nullable(),
  online: z.boolean(),
});
export type Device = z.infer<typeof DeviceSchema>;

export const PairingSessionSchema = z.object({
  /** URL completa que vai no QR (`tapdeck://pair?...`). */
  qrPayload: z.string(),
  host: z.string(),
  port: z.number().int(),
  expiresAt: z.number().int(),
});
export type PairingSession = z.infer<typeof PairingSessionSchema>;

export const ActivityEntrySchema = z.object({
  id: z.number().int(),
  deviceId: Id.nullable(),
  /** `null` se o celular não existe mais. */
  deviceName: z.string().nullable(),
  buttonId: Id.nullable(),
  /** Nome do botão na hora do toque: continua legível se ele for renomeado ou excluído. */
  buttonLabel: z.string(),
  actionType: z.string(),
  ok: z.boolean(),
  errorCode: ErrorCode.nullable(),
  durationMs: z.number().nullable(),
  at: z.number().int(),
});
export type ActivityEntry = z.infer<typeof ActivityEntrySchema>;

export interface ActivityPage {
  items: ActivityEntry[];
  nextCursor: number | null;
}

export const ServerInfoSchema = z.object({
  serverName: z.string(),
  version: z.string(),
  protocolVersion: z.number().int(),
  port: z.number().int(),
  /** Endereço do PC na rede local; `null` se nenhuma rede foi encontrada. */
  host: z.string().nullable(),
});
export type ServerInfo = z.infer<typeof ServerInfoSchema>;

// ---------- Contratos que web/mobile consomem ----------

export type Unsubscribe = () => void;

export interface AuthState {
  /** O PIN de admin já foi definido? */
  configured: boolean;
  authenticated: boolean;
}

export interface TapdeckAuthApi {
  /** Recusa com `UNAUTHORIZED` se ninguém entrou. */
  getAccount(): Promise<Account>;
  signup(input: SignupInput): Promise<Account>;
  login(input: LoginInput): Promise<Account>;
  logout(): Promise<void>;
  /** A resposta é a mesma com ou sem uma conta neste e-mail. */
  requestPasswordReset(input: ForgotPasswordInput): Promise<void>;
  resetPassword(input: ResetPasswordInput): Promise<void>;
  /** `FORBIDDEN`: a senha atual está errada. */
  changePassword(input: ChangePasswordInput): Promise<void>;
}

/** O que a web faz com a conta aberta. Tudo vale só para os dados da própria conta. */
export interface TapdeckApi {
  getLayout(): Promise<Layout>;
  importDeck(backup: DeckBackup): Promise<Layout>;
  createPage(input: CreatePageInput): Promise<Page>;
  updatePage(id: string, input: UpdatePageInput): Promise<Page>;
  deletePage(id: string): Promise<void>;
  reorderPages(input: ReorderPagesInput): Promise<void>;
  createButton(pageId: string, input: CreateButtonInput): Promise<Button>;
  updateButton(id: string, input: UpdateButtonInput): Promise<Button>;
  moveButton(id: string, input: MoveButtonInput): Promise<Button>;
  deleteButton(id: string): Promise<void>;
  listLibrary(): Promise<readonly LibraryItem[]>;
  createLibraryItem(input: CreateLibraryItemInput): Promise<LibraryItem>;
  updateLibraryItem(key: string, input: UpdateLibraryItemInput): Promise<LibraryItem>;
  deleteLibraryItem(key: string): Promise<void>;
  setFavorite(key: string, favorite: boolean): Promise<void>;
  listDevices(): Promise<Device[]>;
  renameDevice(id: string, name: string): Promise<Device>;
  revokeDevice(id: string): Promise<void>;
  /** QR que entra na conta pelo celular. */
  createDeviceLogin(): Promise<DeviceLogin>;
  listPcs(): Promise<Pc[]>;
  renamePc(id: string, name: string): Promise<Pc>;
  unlinkPc(id: string): Promise<void>;
  /** Qual PC mostra este código. Não aprova nada. */
  findPcLink(code: string): Promise<PendingPcLink>;
  approvePcLink(code: string): Promise<void>;
  listActivity(params?: ActivityQuery): Promise<ActivityPage>;
  /** Convites: só o administrador. */
  listInvites(): Promise<Invite[]>;
  createInvite(): Promise<CreatedInvite>;
  cancelInvite(id: string): Promise<void>;
}

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'offline';

export interface TapdeckRealtime {
  getStatus(): ConnectionStatus;
  onStatus(listener: (status: ConnectionStatus) => void): Unsubscribe;
  onLayoutChanged(listener: (revision: number) => void): Unsubscribe;
  connect(): void;
  disconnect(): void;
  /** Toque no botão (device). Resolve com o ack do servidor. */
  press(buttonId: string): Promise<ButtonPressResult>;
}

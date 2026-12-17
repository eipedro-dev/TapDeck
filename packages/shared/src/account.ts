import { z } from 'zod';
import { Id } from './layout';

export const PASSWORD_MIN = 10;
/** Evita gastar processamento com textos enormes. */
export const PASSWORD_MAX = 128;
export const INVITE_TTL_MS = 7 * 24 * 60 * 60_000;
export const PASSWORD_RESET_TTL_MS = 60 * 60_000;

/** Sem diferença entre maiúsculas e minúsculas: `Ana@x.com` e `ana@x.com` são a mesma conta. */
export const Email = z.string().trim().toLowerCase().max(254).pipe(z.email());
export const PersonName = z.string().trim().min(1).max(64);
export const NewPassword = z.string().min(PASSWORD_MIN).max(PASSWORD_MAX);
/** Código aleatório em base64url: convite, recuperação de senha, QR. */
export const SecretCode = z
  .string()
  .min(16)
  .max(128)
  .regex(/^[\w-]+$/);

// ---------- Conta ----------

export const AccountRole = z.enum(['admin', 'member']);
export type AccountRole = z.infer<typeof AccountRole>;

export const AccountSchema = z.object({
  id: Id,
  name: PersonName,
  email: z.string(),
  role: AccountRole,
});
export type Account = z.infer<typeof AccountSchema>;

export const SignupInput = z.object({
  invite: SecretCode,
  name: PersonName,
  email: Email,
  password: NewPassword,
});
export type SignupInput = z.infer<typeof SignupInput>;

export const LoginInput = z.object({
  email: Email,
  // Sem o mínimo: uma senha curta é só uma senha errada.
  password: z.string().min(1).max(PASSWORD_MAX),
});
export type LoginInput = z.infer<typeof LoginInput>;

export const ForgotPasswordInput = z.object({ email: Email });
export type ForgotPasswordInput = z.infer<typeof ForgotPasswordInput>;

export const ResetPasswordInput = z.object({ token: SecretCode, password: NewPassword });
export type ResetPasswordInput = z.infer<typeof ResetPasswordInput>;

export const ChangePasswordInput = z.object({
  currentPassword: LoginInput.shape.password,
  newPassword: NewPassword,
});
export type ChangePasswordInput = z.infer<typeof ChangePasswordInput>;

// ---------- Celular ----------

export const DeviceName = z.string().trim().min(1).max(64);

export const MobileLoginInput = LoginInput.extend({ deviceName: DeviceName });
export type MobileLoginInput = z.infer<typeof MobileLoginInput>;

/** Entra com o código do QR mostrado na web, sem digitar a senha. */
export const MobileClaimInput = z.object({ code: SecretCode, deviceName: DeviceName });
export type MobileClaimInput = z.infer<typeof MobileClaimInput>;

export const RefreshInput = z.object({ refreshToken: z.string().min(16).max(256) });
export type RefreshInput = z.infer<typeof RefreshInput>;

export const SessionTokens = z.object({
  /** Vale minutos. Vai em `Authorization: Bearer`. */
  accessToken: z.string().min(16),
  /** Troca a cada uso. */
  refreshToken: RefreshInput.shape.refreshToken,
});
export type SessionTokens = z.infer<typeof SessionTokens>;

export const MobileSession = SessionTokens.extend({
  account: AccountSchema,
  device: z.object({
    id: Id,
    /** Só vale para os PCs da conta, pelo Wi-Fi. Entregue uma única vez. */
    token: z.string().min(32).max(128),
  }),
});
export type MobileSession = z.infer<typeof MobileSession>;

// ---------- Convites ----------

export const InviteSchema = z.object({
  id: Id,
  createdAt: z.number().int(),
  expiresAt: z.number().int(),
  /** Quem entrou com ele; `null` enquanto ninguém usou. */
  usedBy: PersonName.nullable(),
});
export type Invite = z.infer<typeof InviteSchema>;

export const CreatedInvite = InviteSchema.extend({
  /** Link com o código. Só aparece ao criar: o banco guarda apenas o hash. */
  url: z.string(),
});
export type CreatedInvite = z.infer<typeof CreatedInvite>;

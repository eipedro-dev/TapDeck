import { z } from 'zod';

export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'PAIRING_INVALID',
  'PAIRING_EXPIRED',
  'DEVICE_REVOKED',
  // Cadastro recusado, sem dizer se foi o convite ou o e-mail.
  'SIGNUP_REFUSED',
  'RESET_LINK_INVALID',
  'ACTION_FAILED',
  'PROTOCOL_MISMATCH',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
] as const;

export const ErrorCode = z.enum(ERROR_CODES);
export type ErrorCode = z.infer<typeof ErrorCode>;

export const ApiErrorBody = z.object({
  code: ErrorCode,
  message: z.string(),
  details: z.unknown().optional(),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBody>;

import { Email, NewPassword } from "@tapdeck/shared";
import { z } from "zod";
import { ApiError } from "@/api/api-error";
import { accountStrings as texts } from "@/i18n/pt-br-account";
import { errorMessage } from "./error-message";

// Os campos seguem o contrato, com os erros em português.
export const EmailField = z
  .string()
  .refine((email) => Email.safeParse(email).success, texts.emailInvalid);
export const PasswordField = z.string().min(1, texts.passwordRequired);
export const NewPasswordField = z
  .string()
  .refine((password) => NewPassword.safeParse(password).success, texts.passwordLength);

export const samePassword = { message: texts.passwordMismatch, path: ["confirm"] };

const RetryAfter = z.object({ retryAfterSeconds: z.number() });

/** Mensagem de um formulário da conta. `known`: o que cada recusa quer dizer nele. */
export function accountError(
  error: unknown,
  known: Partial<Record<ApiError["code"], string>> = {},
): string {
  if (!(error instanceof ApiError)) return errorMessage(error);
  const retry = RetryAfter.safeParse(error.details);
  if (error.code === "RATE_LIMITED" && retry.success) {
    const seconds = Math.ceil(retry.data.retryAfterSeconds);
    return texts.locked(
      seconds < 60 ? texts.seconds(seconds) : texts.minutes(Math.ceil(seconds / 60)),
    );
  }
  return known[error.code] ?? errorMessage(error);
}

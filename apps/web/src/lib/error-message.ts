import { ApiError } from "@/api/api-error";
import { ERROR_MESSAGES } from "@/i18n/pt-br";

export const errorMessage = (error: unknown): string =>
  ERROR_MESSAGES[error instanceof ApiError ? error.code : "INTERNAL_ERROR"];

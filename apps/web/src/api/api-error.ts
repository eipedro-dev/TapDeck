import type { ErrorCode } from "@tapdeck/shared";

/** Falha de um pedido à nuvem. `UNREACHABLE`: ela nem respondeu. */
export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode | "UNREACHABLE",
    readonly details?: unknown,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

export const isUnauthorized = (error: unknown): boolean =>
  error instanceof ApiError && error.code === "UNAUTHORIZED";

import type { ErrorCode } from "@tapdeck/shared";

/** Falha de um pedido ao servidor. `UNREACHABLE`: ele nem respondeu. */
export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode | "UNREACHABLE",
    readonly details?: unknown,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

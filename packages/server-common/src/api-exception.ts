import { HttpException, HttpStatus } from '@nestjs/common';
import type { ErrorCode } from '@tapdeck/shared';

const STATUS = {
  VALIDATION_ERROR: HttpStatus.BAD_REQUEST,
  UNAUTHORIZED: HttpStatus.UNAUTHORIZED,
  FORBIDDEN: HttpStatus.FORBIDDEN,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  CONFLICT: HttpStatus.CONFLICT,
  PAIRING_INVALID: HttpStatus.BAD_REQUEST,
  PAIRING_EXPIRED: HttpStatus.GONE,
  DEVICE_REVOKED: HttpStatus.UNAUTHORIZED,
  SIGNUP_REFUSED: HttpStatus.BAD_REQUEST,
  RESET_LINK_INVALID: HttpStatus.BAD_REQUEST,
  ACTION_FAILED: HttpStatus.UNPROCESSABLE_ENTITY,
  PROTOCOL_MISMATCH: HttpStatus.BAD_REQUEST,
  RATE_LIMITED: HttpStatus.TOO_MANY_REQUESTS,
  INTERNAL_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
} satisfies Record<ErrorCode, HttpStatus>;

/** Erro com código estável do contrato (`ErrorCode`). */
export class ApiException extends HttpException {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message, STATUS[code]);
  }
}

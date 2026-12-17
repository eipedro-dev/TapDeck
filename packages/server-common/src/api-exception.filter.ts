import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { ApiErrorBody, ErrorCode } from '@tapdeck/shared';
import type { Response } from 'express';
import { ApiException } from './api-exception';
import { loggable } from './loggable';

const CODE_BY_STATUS: Partial<Record<number, ErrorCode>> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  413: 'VALIDATION_ERROR',
};

/** Toda resposta de erro sai como `{ code, message, details? }`, sem detalhes internos. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const code =
      exception instanceof ApiException
        ? exception.code
        : (CODE_BY_STATUS[status] ?? 'INTERNAL_ERROR');
    if (code === 'INTERNAL_ERROR') this.logger.error(loggable(exception));

    const body: ApiErrorBody = {
      code,
      message:
        code === 'INTERNAL_ERROR' || !(exception instanceof HttpException)
          ? 'Internal error'
          : exception.message,
      ...(exception instanceof ApiException &&
        exception.details !== undefined && { details: exception.details }),
    };
    response.status(status).json(body);
  }
}

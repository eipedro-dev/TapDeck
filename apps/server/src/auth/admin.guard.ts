import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiException } from '../common/api-exception';
import { AuthService } from './auth.service';
import { readSessionCookie } from './session-cookie';

/** Exige a sessão aberta com o PIN na central web. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const { cookie } = context.switchToHttp().getRequest<Request>().headers;
    if (this.auth.isValidSession(readSessionCookie(cookie))) return true;
    throw new ApiException('UNAUTHORIZED', 'Admin session required');
  }
}

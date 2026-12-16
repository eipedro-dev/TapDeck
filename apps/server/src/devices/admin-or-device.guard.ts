import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from '../auth/auth.service';
import { readSessionCookie } from '../auth/session-cookie';
import { ApiException } from '../common/api-exception';
import { DevicesService } from './devices.service';

/** Aceita a sessão da web ou `Authorization: Bearer <token>` de um aparelho pareado. */
@Injectable()
export class AdminOrDeviceGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly devices: DevicesService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const { authorization, cookie } = context
      .switchToHttp()
      .getRequest<Request>().headers;
    const token = /^Bearer (\S+)$/.exec(authorization ?? '')?.[1];
    if (token && this.devices.authenticate(token)) return true;
    if (this.auth.isValidSession(readSessionCookie(cookie))) return true;
    throw new ApiException('UNAUTHORIZED', 'Unknown device or session');
  }
}

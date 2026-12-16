import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { ApiException } from '@tapdeck/server-common';
import type { Request } from 'express';
import { DevicesService } from './devices.service';

/** Só um celular da conta deste PC, com `Authorization: Bearer <token>`. */
@Injectable()
export class DeviceGuard implements CanActivate {
  constructor(private readonly devices: DevicesService) {}

  canActivate(context: ExecutionContext): boolean {
    const { authorization } = context
      .switchToHttp()
      .getRequest<Request>().headers;
    const token = /^Bearer (\S+)$/.exec(authorization ?? '')?.[1];
    if (token && this.devices.authenticate(token)) return true;
    throw new ApiException('UNAUTHORIZED', 'Unknown device');
  }
}

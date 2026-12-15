import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiException } from '../common/api-exception';
import { DevicesService } from './devices.service';

/** Exige `Authorization: Bearer <token>` de um aparelho pareado. */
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

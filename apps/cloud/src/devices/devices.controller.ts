import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  type Device,
  type DeviceLogin,
  Id,
  RenameDeviceInput,
} from '@tapdeck/shared';
import { UserId } from '../common/access';
import { DeviceLoginService } from './device-login.service';
import { DevicesService } from './devices.service';

@Controller('devices')
export class DevicesController {
  constructor(
    private readonly devices: DevicesService,
    private readonly logins: DeviceLoginService,
  ) {}

  @Get()
  list(@UserId() userId: string): Promise<Device[]> {
    return this.devices.list(userId);
  }

  /** QR que entra nesta conta pelo celular. */
  @Post('login-code')
  createLoginCode(@UserId() userId: string): DeviceLogin {
    return this.logins.createQr(userId);
  }

  @Patch(':id')
  rename(
    @UserId() userId: string,
    @Param('id', { schema: Id }) id: string,
    @Body({ schema: RenameDeviceInput }) { name }: RenameDeviceInput,
  ): Promise<Device> {
    return this.devices.rename(userId, id, name);
  }

  @Delete(':id')
  @HttpCode(204)
  revoke(
    @UserId() userId: string,
    @Param('id', { schema: Id }) id: string,
  ): Promise<void> {
    return this.devices.revoke(userId, id);
  }
}

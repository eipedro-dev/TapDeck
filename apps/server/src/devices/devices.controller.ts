import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { type Device, Id, RenameDeviceInput } from '@tapdeck/shared';
import { AdminGuard } from '../auth/admin.guard';
import { DevicesService } from './devices.service';

@Controller('devices')
@UseGuards(AdminGuard)
export class DevicesController {
  constructor(private readonly devices: DevicesService) {}

  @Get()
  list(): Device[] {
    return this.devices.list();
  }

  @Patch(':id')
  rename(
    @Param('id', { schema: Id }) id: string,
    @Body({ schema: RenameDeviceInput }) { name }: RenameDeviceInput,
  ): Device {
    return this.devices.rename(id, name);
  }

  @Delete(':id')
  @HttpCode(204)
  revoke(@Param('id', { schema: Id }) id: string): void {
    this.devices.revoke(id);
  }
}

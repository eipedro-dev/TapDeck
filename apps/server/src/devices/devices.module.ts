import { Module } from '@nestjs/common';
import { DeviceGuard } from './device.guard';
import { DevicesService } from './devices.service';

@Module({
  providers: [DevicesService, DeviceGuard],
  exports: [DevicesService, DeviceGuard],
})
export class DevicesModule {}

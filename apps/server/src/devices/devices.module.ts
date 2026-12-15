import { Module } from '@nestjs/common';
import { DeviceRepository } from './device.repository';
import { DevicesService } from './devices.service';

@Module({
  providers: [DeviceRepository, DevicesService],
  exports: [DevicesService],
})
export class DevicesModule {}

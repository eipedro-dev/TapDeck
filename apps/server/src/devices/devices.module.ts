import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminOrDeviceGuard } from './admin-or-device.guard';
import { DeviceRepository } from './device.repository';
import { DevicesController } from './devices.controller';
import { DevicesService } from './devices.service';

@Module({
  imports: [AuthModule],
  controllers: [DevicesController],
  providers: [DeviceRepository, DevicesService, AdminOrDeviceGuard],
  exports: [DevicesService, AdminOrDeviceGuard],
})
export class DevicesModule {}

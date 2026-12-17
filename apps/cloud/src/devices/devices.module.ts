import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module';
import { DeviceLoginService } from './device-login.service';
import { DeviceRepository } from './device.repository';
import { DevicesController } from './devices.controller';
import { DevicesService } from './devices.service';
import { MobileAuthController } from './mobile-auth.controller';

@Module({
  imports: [AccountsModule],
  controllers: [DevicesController, MobileAuthController],
  providers: [DeviceRepository, DevicesService, DeviceLoginService],
  exports: [DevicesService],
})
export class DevicesModule {}

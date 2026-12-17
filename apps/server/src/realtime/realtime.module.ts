import { Module } from '@nestjs/common';
import { ActionsModule } from '../actions/actions.module';
import { ActivityModule } from '../activity/activity.module';
import { AuthModule } from '../auth/auth.module';
import { DevicesModule } from '../devices/devices.module';
import { LayoutModule } from '../layout/layout.module';
import { AdminGateway } from './admin.gateway';
import { ButtonPressService } from './button-press.service';
import { ButtonTestController } from './button-test.controller';
import { DeviceGateway } from './device.gateway';

@Module({
  imports: [
    ActionsModule,
    ActivityModule,
    AuthModule,
    DevicesModule,
    LayoutModule,
  ],
  controllers: [ButtonTestController],
  providers: [ButtonPressService, DeviceGateway, AdminGateway],
})
export class RealtimeModule {}

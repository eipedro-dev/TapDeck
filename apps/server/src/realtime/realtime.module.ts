import { Module } from '@nestjs/common';
import { ActionsModule } from '../actions/actions.module';
import { ActivityModule } from '../activity/activity.module';
import { DevicesModule } from '../devices/devices.module';
import { LayoutModule } from '../layout/layout.module';
import { PlatformModule } from '../platform/platform.module';
import { ButtonPressService } from './button-press.service';
import { DeviceGateway } from './device.gateway';
import { TogglesService } from './toggles.service';

@Module({
  imports: [
    ActionsModule,
    ActivityModule,
    DevicesModule,
    LayoutModule,
    PlatformModule,
  ],
  providers: [ButtonPressService, DeviceGateway, TogglesService],
})
export class RealtimeModule {}

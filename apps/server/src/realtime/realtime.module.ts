import { Module } from '@nestjs/common';
import { ActionsModule } from '../actions/actions.module';
import { DevicesModule } from '../devices/devices.module';
import { LayoutModule } from '../layout/layout.module';
import { ButtonPressService } from './button-press.service';
import { DeviceGateway } from './device.gateway';

@Module({
  imports: [ActionsModule, DevicesModule, LayoutModule],
  providers: [ButtonPressService, DeviceGateway],
})
export class RealtimeModule {}

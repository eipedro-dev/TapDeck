import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module';
import { ActivityModule } from '../activity/activity.module';
import { DevicesModule } from '../devices/devices.module';
import { LayoutModule } from '../layout/layout.module';
import { PcsModule } from '../pcs/pcs.module';
import { WebGateway } from './web.gateway';

@Module({
  imports: [
    AccountsModule,
    ActivityModule,
    DevicesModule,
    LayoutModule,
    PcsModule,
  ],
  providers: [WebGateway],
})
export class WebModule {}

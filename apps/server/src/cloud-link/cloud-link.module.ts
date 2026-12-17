import { Module } from '@nestjs/common';
import { ActionsModule } from '../actions/actions.module';
import { ActivityModule } from '../activity/activity.module';
import { DevicesModule } from '../devices/devices.module';
import { ActivitySender } from './activity-sender';
import { CloudClient } from './cloud-client';
import { CloudConnection } from './cloud-connection';
import { CloudLinkService } from './cloud-link.service';
import { CLOUD_DELAYS, DEFAULT_DELAYS } from './delays';
import { LinkTerminal } from './link-terminal';

@Module({
  imports: [ActionsModule, ActivityModule, DevicesModule],
  providers: [
    { provide: CLOUD_DELAYS, useValue: DEFAULT_DELAYS },
    ActivitySender,
    CloudClient,
    CloudConnection,
    CloudLinkService,
    LinkTerminal,
  ],
})
export class CloudLinkModule {}

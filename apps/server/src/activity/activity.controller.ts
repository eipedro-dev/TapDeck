import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { type ActivityPage, ActivityQuery } from '@tapdeck/shared';
import { AdminGuard } from '../auth/admin.guard';
import { ActivityService } from './activity.service';

@Controller('activity')
@UseGuards(AdminGuard)
export class ActivityController {
  constructor(private readonly activity: ActivityService) {}

  @Get()
  list(@Query({ schema: ActivityQuery }) query: ActivityQuery): ActivityPage {
    return this.activity.list(ActivityQuery.parse(query));
  }
}

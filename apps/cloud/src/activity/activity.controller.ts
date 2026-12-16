import { Controller, Get, Query } from '@nestjs/common';
import { type ActivityPage, ActivityQuery } from '@tapdeck/shared';
import type { z } from 'zod';
import { UserId } from '../common/access';
import { ActivityService } from './activity.service';

@Controller('activity')
export class ActivityController {
  constructor(private readonly activity: ActivityService) {}

  @Get()
  list(
    @UserId() userId: string,
    @Query({ schema: ActivityQuery }) query: z.output<typeof ActivityQuery>,
  ): Promise<ActivityPage> {
    return this.activity.list(userId, query);
  }
}

import { Module } from '@nestjs/common';
import { ActivityOutbox } from './activity-outbox';

@Module({ providers: [ActivityOutbox], exports: [ActivityOutbox] })
export class ActivityModule {}

import { Module } from '@nestjs/common';
import { PlatformModule } from '../platform/platform.module';
import { ActionDispatcher } from './action-dispatcher';

@Module({
  imports: [PlatformModule],
  providers: [ActionDispatcher],
  exports: [ActionDispatcher],
})
export class ActionsModule {}

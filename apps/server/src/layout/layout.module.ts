import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DevicesModule } from '../devices/devices.module';
import { LayoutController } from './layout.controller';
import { LayoutRepository } from './layout.repository';
import { LayoutService } from './layout.service';

@Module({
  imports: [AuthModule, DevicesModule],
  controllers: [LayoutController],
  providers: [LayoutRepository, LayoutService],
  exports: [LayoutService],
})
export class LayoutModule {}

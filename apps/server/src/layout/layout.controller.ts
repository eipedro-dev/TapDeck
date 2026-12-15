import { Controller, Get, UseGuards } from '@nestjs/common';
import type { Layout } from '@tapdeck/shared';
import { DeviceGuard } from '../devices/device.guard';
import { LayoutService } from './layout.service';

@Controller('layout')
@UseGuards(DeviceGuard)
export class LayoutController {
  constructor(private readonly layout: LayoutService) {}

  @Get()
  getLayout(): Layout {
    return this.layout.getLayout();
  }
}

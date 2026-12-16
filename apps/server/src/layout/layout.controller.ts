import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  type Button,
  CreateButtonInput,
  CreatePageInput,
  Id,
  type Layout,
  MoveButtonInput,
  type Page,
  ReorderPagesInput,
  UpdateButtonInput,
  UpdatePageInput,
} from '@tapdeck/shared';
import { AdminGuard } from '../auth/admin.guard';
import { AdminOrDeviceGuard } from '../devices/admin-or-device.guard';
import { LayoutService } from './layout.service';

@Controller()
export class LayoutController {
  constructor(private readonly layout: LayoutService) {}

  @Get('layout')
  @UseGuards(AdminOrDeviceGuard)
  getLayout(): Layout {
    return this.layout.getLayout();
  }

  @Post('pages')
  @UseGuards(AdminGuard)
  createPage(@Body({ schema: CreatePageInput }) input: CreatePageInput): Page {
    return this.layout.createPage(input);
  }

  @Put('pages/reorder')
  @HttpCode(204)
  @UseGuards(AdminGuard)
  reorderPages(
    @Body({ schema: ReorderPagesInput }) { ids }: ReorderPagesInput,
  ): void {
    this.layout.reorderPages(ids);
  }

  @Patch('pages/:id')
  @UseGuards(AdminGuard)
  updatePage(
    @Param('id', { schema: Id }) id: string,
    @Body({ schema: UpdatePageInput }) input: UpdatePageInput,
  ): Page {
    return this.layout.updatePage(id, input);
  }

  @Delete('pages/:id')
  @HttpCode(204)
  @UseGuards(AdminGuard)
  deletePage(@Param('id', { schema: Id }) id: string): void {
    this.layout.deletePage(id);
  }

  @Post('pages/:id/buttons')
  @UseGuards(AdminGuard)
  createButton(
    @Param('id', { schema: Id }) pageId: string,
    @Body({ schema: CreateButtonInput }) input: CreateButtonInput,
  ): Button {
    return this.layout.createButton(pageId, input);
  }

  @Patch('buttons/:id')
  @UseGuards(AdminGuard)
  updateButton(
    @Param('id', { schema: Id }) id: string,
    @Body({ schema: UpdateButtonInput }) input: UpdateButtonInput,
  ): Button {
    return this.layout.updateButton(id, input);
  }

  @Post('buttons/:id/move')
  @HttpCode(200)
  @UseGuards(AdminGuard)
  moveButton(
    @Param('id', { schema: Id }) id: string,
    @Body({ schema: MoveButtonInput }) target: MoveButtonInput,
  ): Button {
    return this.layout.moveButton(id, target);
  }

  @Delete('buttons/:id')
  @HttpCode(204)
  @UseGuards(AdminGuard)
  deleteButton(@Param('id', { schema: Id }) id: string): void {
    this.layout.deleteButton(id);
  }
}

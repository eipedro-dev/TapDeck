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
} from '@nestjs/common';
import {
  type Button,
  CreateButtonInput,
  CreatePageInput,
  DeckBackup,
  Id,
  type Layout,
  MoveButtonInput,
  type Page,
  ReorderPagesInput,
  UpdateButtonInput,
  UpdatePageInput,
} from '@tapdeck/shared';
import { UserId } from '../common/access';
import { DeckImportService } from './deck-import.service';
import { LayoutService } from './layout.service';

@Controller()
export class LayoutController {
  constructor(
    private readonly layout: LayoutService,
    private readonly imports: DeckImportService,
  ) {}

  @Get('layout')
  getLayout(@UserId() userId: string): Promise<Layout> {
    return this.layout.getLayout(userId);
  }

  /** Troca o deck, os botões personalizados e os favoritos pelos do arquivo. */
  @Post('layout/import')
  @HttpCode(200)
  import(
    @UserId() userId: string,
    @Body({ schema: DeckBackup }) backup: DeckBackup,
  ): Promise<Layout> {
    return this.imports.import(userId, backup);
  }

  @Post('pages')
  createPage(
    @UserId() userId: string,
    @Body({ schema: CreatePageInput }) input: CreatePageInput,
  ): Promise<Page> {
    return this.layout.createPage(userId, input);
  }

  @Put('pages/reorder')
  @HttpCode(204)
  reorderPages(
    @UserId() userId: string,
    @Body({ schema: ReorderPagesInput }) { ids }: ReorderPagesInput,
  ): Promise<void> {
    return this.layout.reorderPages(userId, ids);
  }

  @Patch('pages/:id')
  updatePage(
    @UserId() userId: string,
    @Param('id', { schema: Id }) id: string,
    @Body({ schema: UpdatePageInput }) input: UpdatePageInput,
  ): Promise<Page> {
    return this.layout.updatePage(userId, id, input);
  }

  @Delete('pages/:id')
  @HttpCode(204)
  deletePage(
    @UserId() userId: string,
    @Param('id', { schema: Id }) id: string,
  ): Promise<void> {
    return this.layout.deletePage(userId, id);
  }

  @Post('pages/:id/buttons')
  createButton(
    @UserId() userId: string,
    @Param('id', { schema: Id }) pageId: string,
    @Body({ schema: CreateButtonInput }) input: CreateButtonInput,
  ): Promise<Button> {
    return this.layout.createButton(userId, pageId, input);
  }

  @Patch('buttons/:id')
  updateButton(
    @UserId() userId: string,
    @Param('id', { schema: Id }) id: string,
    @Body({ schema: UpdateButtonInput }) input: UpdateButtonInput,
  ): Promise<Button> {
    return this.layout.updateButton(userId, id, input);
  }

  @Post('buttons/:id/move')
  @HttpCode(200)
  moveButton(
    @UserId() userId: string,
    @Param('id', { schema: Id }) id: string,
    @Body({ schema: MoveButtonInput }) target: MoveButtonInput,
  ): Promise<Button> {
    return this.layout.moveButton(userId, id, target);
  }

  @Delete('buttons/:id')
  @HttpCode(204)
  deleteButton(
    @UserId() userId: string,
    @Param('id', { schema: Id }) id: string,
  ): Promise<void> {
    return this.layout.deleteButton(userId, id);
  }
}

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
  CreateLibraryItemInput,
  FavoriteInput,
  Id,
  type LibraryItem,
  UpdateLibraryItemInput,
} from '@tapdeck/shared';
import { UserId } from '../common/access';
import { LibraryService } from './library.service';

@Controller('library')
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get()
  list(@UserId() userId: string): Promise<LibraryItem[]> {
    return this.library.list(userId);
  }

  @Post()
  create(
    @UserId() userId: string,
    @Body({ schema: CreateLibraryItemInput }) input: CreateLibraryItemInput,
  ): Promise<LibraryItem> {
    return this.library.create(userId, input);
  }

  @Patch(':key')
  update(
    @UserId() userId: string,
    @Param('key', { schema: Id }) key: string,
    @Body({ schema: UpdateLibraryItemInput }) input: UpdateLibraryItemInput,
  ): Promise<LibraryItem> {
    return this.library.update(userId, key, input);
  }

  @Delete(':key')
  @HttpCode(204)
  delete(
    @UserId() userId: string,
    @Param('key', { schema: Id }) key: string,
  ): Promise<void> {
    return this.library.delete(userId, key);
  }

  @Put(':key/favorite')
  @HttpCode(204)
  setFavorite(
    @UserId() userId: string,
    @Param('key', { schema: Id }) key: string,
    @Body({ schema: FavoriteInput }) { favorite }: FavoriteInput,
  ): Promise<void> {
    return this.library.setFavorite(userId, key, favorite);
  }
}

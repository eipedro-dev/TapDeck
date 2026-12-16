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
  CreateLibraryItemInput,
  FavoriteInput,
  Id,
  type LibraryItem,
  UpdateLibraryItemInput,
} from '@tapdeck/shared';
import { AdminGuard } from '../auth/admin.guard';
import { LibraryService } from './library.service';

@Controller('library')
@UseGuards(AdminGuard)
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get()
  list(): LibraryItem[] {
    return this.library.list();
  }

  @Post()
  create(
    @Body({ schema: CreateLibraryItemInput }) input: CreateLibraryItemInput,
  ): LibraryItem {
    return this.library.create(input);
  }

  @Patch(':key')
  update(
    @Param('key', { schema: Id }) key: string,
    @Body({ schema: UpdateLibraryItemInput }) input: UpdateLibraryItemInput,
  ): LibraryItem {
    return this.library.update(key, input);
  }

  @Delete(':key')
  @HttpCode(204)
  delete(@Param('key', { schema: Id }) key: string): void {
    this.library.delete(key);
  }

  @Put(':key/favorite')
  @HttpCode(204)
  setFavorite(
    @Param('key', { schema: Id }) key: string,
    @Body({ schema: FavoriteInput }) { favorite }: FavoriteInput,
  ): void {
    this.library.setFavorite(key, favorite);
  }
}

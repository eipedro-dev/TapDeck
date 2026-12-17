import { Module } from '@nestjs/common';
import { LibraryModule } from '../library/library.module';
import { DeckImportService } from './deck-import.service';
import { LayoutController } from './layout.controller';
import { LayoutRepository } from './layout.repository';
import { LayoutService } from './layout.service';

@Module({
  imports: [LibraryModule],
  controllers: [LayoutController],
  providers: [LayoutRepository, LayoutService, DeckImportService],
  exports: [LayoutService],
})
export class LayoutModule {}

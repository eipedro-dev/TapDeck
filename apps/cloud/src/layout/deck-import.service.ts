import { Injectable } from '@nestjs/common';
import type { DeckBackup, Layout } from '@tapdeck/shared';
import { LibraryService } from '../library/library.service';
import { LayoutService } from './layout.service';

/** Traz um arquivo de "Exportar backup" para a conta, no lugar do que ela tem. */
@Injectable()
export class DeckImportService {
  constructor(
    private readonly layout: LayoutService,
    private readonly library: LibraryService,
  ) {}

  import(
    userId: string,
    { pages, customButtons, favorites }: DeckBackup,
  ): Promise<Layout> {
    const { statements, keys } = this.library.replaceItems(
      userId,
      customButtons,
      favorites,
    );
    const linked = pages.map((page) => ({
      ...page,
      buttons: page.buttons.map(({ libraryKey, ...button }) => {
        const key = libraryKey && keys.get(libraryKey);
        return key ? { ...button, libraryKey: key } : button;
      }),
    }));
    return this.layout.replaceDeck(userId, linked, statements);
  }
}

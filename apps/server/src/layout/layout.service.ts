import { Injectable } from '@nestjs/common';
import { type Button, DEFAULT_LAYOUT, type Layout } from '@tapdeck/shared';

/** Deck fixo por enquanto. Na T2.4 passa a vir do banco, editado pela web. */
@Injectable()
export class LayoutService {
  private readonly buttons = new Map<string, Button>(
    DEFAULT_LAYOUT.pages
      .flatMap((page) => page.buttons)
      .map((button) => [button.id, button]),
  );

  getLayout(): Layout {
    return DEFAULT_LAYOUT;
  }

  findButton(id: string): Button | undefined {
    return this.buttons.get(id);
  }
}

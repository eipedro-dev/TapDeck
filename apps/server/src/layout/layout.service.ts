import { Injectable } from '@nestjs/common';
import type { Button, Layout } from '@tapdeck/shared';
import { LinkStore } from '../database/link-store';

const EMPTY: Layout = { revision: 0, pages: [] };

/** O deck da conta, lido da cópia deste PC. Quem edita é a web, na nuvem. */
@Injectable()
export class LayoutService {
  constructor(private readonly store: LinkStore) {}

  get(): Layout {
    return this.store.state?.layout ?? EMPTY;
  }

  findButton(id: string): Button | undefined {
    return this.get()
      .pages.flatMap(({ buttons }) => buttons)
      .find((button) => button.id === id);
  }
}

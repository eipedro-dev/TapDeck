import { Injectable } from '@nestjs/common';
import { ApiException } from '@tapdeck/server-common';
import {
  ACCOUNT_LIMITS,
  type Button,
  type CreateButtonInput,
  CreatePageInput,
  DEFAULT_LAYOUT,
  type Layout,
  type MoveButtonInput,
  type Page,
  type UpdateButtonInput,
  type UpdatePageInput,
} from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import { Subject } from 'rxjs';
import { KeyedQueue } from '../common/keyed-queue';
import type { Statement } from '../database/database';
import { LayoutRepository } from './layout.repository';

export interface LayoutChange {
  userId: string;
  revision: number;
}
type Cell = Pick<Button, 'pageId' | 'row' | 'col'>;

/** O deck de cada conta. Toda mudança é gravada inteira, sobe a `revision` e avisa quem usa. */
@Injectable()
export class LayoutService {
  readonly changed = new Subject<LayoutChange>();
  private readonly queue = new KeyedQueue();

  constructor(private readonly repository: LayoutRepository) {}

  getLayout(userId: string): Promise<Layout> {
    return this.repository.read(userId);
  }

  /** Comandos que criam o deck inicial, para gravar junto com a conta nova. */
  defaultDeck(userId: string): Statement[] {
    return this.repository.insertPages(
      userId,
      withNewIds(DEFAULT_LAYOUT.pages),
    );
  }

  /** Troca o deck inteiro. `extra` são outros comandos para a mesma gravação. */
  replaceDeck(
    userId: string,
    pages: Page[],
    extra: Statement[],
  ): Promise<Layout> {
    return this.change(userId, () => [
      ...this.repository.deleteAll(userId),
      ...this.repository.insertPages(userId, withNewIds(pages)),
      ...extra,
    ]);
  }

  async createPage(userId: string, input: CreatePageInput): Promise<Page> {
    const { name, rows, cols, copyFrom } = CreatePageInput.parse(input);
    const id = randomUUID();
    const layout = await this.change(userId, (current) => {
      if (current.pages.length >= ACCOUNT_LIMITS.pages) {
        throw new ApiException('CONFLICT', 'Too many pages');
      }
      const source =
        copyFrom === undefined ? null : requirePage(current, copyFrom);
      const last = current.pages.at(-1)?.position ?? -1;
      return this.repository.insertPages(userId, [
        {
          id,
          name,
          rows: source?.rows ?? rows,
          cols: source?.cols ?? cols,
          position: last + 1,
          buttons: (source?.buttons ?? []).map((button) => ({
            ...button,
            id: randomUUID(),
          })),
        },
      ]);
    });
    return requirePage(layout, id);
  }

  async updatePage(
    userId: string,
    id: string,
    input: UpdatePageInput,
  ): Promise<Page> {
    const layout = await this.change(userId, (current) => {
      const page = { ...requirePage(current, id), ...input };
      const outside = page.buttons.some(
        ({ row, col }) => row >= page.rows || col >= page.cols,
      );
      if (outside) {
        throw new ApiException(
          'CONFLICT',
          'Buttons would fall outside the grid',
        );
      }
      return [this.repository.updatePage(userId, id, input)];
    });
    return requirePage(layout, id);
  }

  async deletePage(userId: string, id: string): Promise<void> {
    await this.change(userId, (current) => {
      requirePage(current, id);
      if (current.pages.length === 1) {
        throw new ApiException('CONFLICT', 'The deck needs at least one page');
      }
      return this.repository.deletePage(userId, id);
    });
  }

  async reorderPages(userId: string, ids: string[]): Promise<void> {
    await this.change(userId, ({ pages }) => {
      const sameIds =
        ids.length === pages.length &&
        new Set(ids).size === ids.length &&
        pages.every((page) => ids.includes(page.id));
      if (!sameIds) {
        throw new ApiException('VALIDATION_ERROR', 'Send every page id once');
      }
      return ids.map((id, position) =>
        this.repository.updatePage(userId, id, { position }),
      );
    });
  }

  async createButton(
    userId: string,
    pageId: string,
    input: CreateButtonInput,
  ): Promise<Button> {
    const button = { ...input, id: randomUUID(), pageId };
    const layout = await this.change(userId, (current) => {
      if (findButtonAt(current, button)) {
        throw new ApiException('CONFLICT', 'The cell already has a button');
      }
      return [this.repository.insertButton(userId, button)];
    });
    return requireButton(layout, button.id);
  }

  async updateButton(
    userId: string,
    id: string,
    input: UpdateButtonInput,
  ): Promise<Button> {
    const layout = await this.change(userId, (current) => {
      requireButton(current, id);
      return [this.repository.updateButton(userId, id, input)];
    });
    return requireButton(layout, id);
  }

  /** Se a célula de destino tiver um botão, os dois trocam de lugar. */
  async moveButton(
    userId: string,
    id: string,
    target: MoveButtonInput,
  ): Promise<Button> {
    const layout = await this.change(userId, (current) => {
      const { pageId, row, col } = requireButton(current, id);
      const other = findButtonAt(current, target);
      if (other?.id === id) return [];

      const move = (button: string, cell: Partial<Cell>) =>
        this.repository.updateButton(userId, button, cell);
      if (!other) return [move(id, target)];
      // O índice único não aceita dois botões na mesma célula, nem por um instante.
      return [
        move(other.id, { row: -1 }),
        move(id, target),
        move(other.id, { pageId, row, col }),
      ];
    });
    return requireButton(layout, id);
  }

  async deleteButton(userId: string, id: string): Promise<void> {
    await this.change(userId, (current) => {
      requireButton(current, id);
      return [this.repository.deleteButton(userId, id)];
    });
  }

  /** Confere o deck atual, grava o que `plan` devolver e avisa. Sem comandos, nada muda. */
  private change(
    userId: string,
    plan: (current: Layout) => Statement[],
  ): Promise<Layout> {
    return this.queue.run(userId, async () => {
      const current = await this.repository.read(userId);
      const statements = plan(current);
      if (statements.length === 0) return current;
      const layout = await this.repository.write(userId, statements);
      this.changed.next({ userId, revision: layout.revision });
      return layout;
    });
  }
}

/** Os ids do deck inicial e de um backup se repetem entre as contas; os do banco não podem. */
const withNewIds = (pages: readonly Page[]): Page[] =>
  pages.map((page, position) => ({
    ...page,
    id: randomUUID(),
    position,
    buttons: page.buttons.map((button) => ({ ...button, id: randomUUID() })),
  }));

function requirePage({ pages }: Layout, id: string): Page {
  const page = pages.find((entry) => entry.id === id);
  if (!page) throw new ApiException('NOT_FOUND', 'Unknown page');
  return page;
}

function requireButton({ pages }: Layout, id: string): Button {
  const button = pages
    .flatMap((page) => page.buttons)
    .find((entry) => entry.id === id);
  if (!button) throw new ApiException('NOT_FOUND', 'Unknown button');
  return button;
}

/** O botão da célula, se houver. A célula precisa existir na grade. */
function findButtonAt(
  layout: Layout,
  { pageId, row, col }: Cell,
): Button | undefined {
  const page = requirePage(layout, pageId);
  if (row >= page.rows || col >= page.cols) {
    throw new ApiException('VALIDATION_ERROR', 'Cell outside the page grid');
  }
  return page.buttons.find((entry) => entry.row === row && entry.col === col);
}

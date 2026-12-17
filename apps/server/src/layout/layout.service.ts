import { Injectable } from '@nestjs/common';
import {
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
import { ApiException } from '../common/api-exception';
import {
  type Cell,
  LayoutRepository,
  type PageFields,
} from './layout.repository';

/** O deck. Toda mudança é gravada inteira, sobe a `revision` e avisa quem está conectado. */
@Injectable()
export class LayoutService {
  /** A nova `revision`, a cada mudança gravada. */
  readonly changed = new Subject<number>();

  constructor(private readonly repository: LayoutRepository) {
    this.createDefaultDeck();
  }

  getRevision(): number {
    return this.repository.getRevision() ?? 0;
  }

  getLayout(): Layout {
    const buttons = this.repository.listButtons();
    return {
      revision: this.getRevision(),
      pages: this.repository.listPages().map((page) => ({
        ...page,
        buttons: buttons.filter((button) => button.pageId === page.id),
      })),
    };
  }

  findButton(id: string): Button | undefined {
    return this.repository.findButton(id);
  }

  createPage(input: CreatePageInput): Page {
    const { name, rows, cols, copyFrom } = CreatePageInput.parse(input);
    const source = copyFrom === undefined ? null : this.requirePage(copyFrom);
    const page: PageFields = {
      id: randomUUID(),
      name,
      rows: source?.rows ?? rows,
      cols: source?.cols ?? cols,
      position: this.repository.nextPosition(),
    };
    const copies = source ? this.repository.listButtons(source.id) : [];
    this.change(() => {
      this.repository.insertPage(page);
      for (const button of copies) {
        this.repository.insertButton({
          ...button,
          id: randomUUID(),
          pageId: page.id,
        });
      }
    });
    return this.pageWithButtons(page.id);
  }

  updatePage(id: string, input: UpdatePageInput): Page {
    const page = { ...this.requirePage(id), ...input };
    const outside = this.repository
      .listButtons(id)
      .some(({ row, col }) => row >= page.rows || col >= page.cols);
    if (outside) {
      throw new ApiException('CONFLICT', 'Buttons would fall outside the grid');
    }
    this.change(() => this.repository.updatePage(id, input));
    return this.pageWithButtons(id);
  }

  deletePage(id: string): void {
    this.requirePage(id);
    if (this.repository.countPages() === 1) {
      throw new ApiException('CONFLICT', 'The deck needs at least one page');
    }
    this.change(() => this.repository.deletePage(id));
  }

  reorderPages(ids: string[]): void {
    const current = this.repository.listPages().map((page) => page.id);
    const sameIds =
      ids.length === current.length &&
      new Set(ids).size === ids.length &&
      ids.every((id) => current.includes(id));
    if (!sameIds) {
      throw new ApiException('VALIDATION_ERROR', 'Send every page id once');
    }
    this.change(() =>
      ids.forEach((id, position) =>
        this.repository.updatePage(id, { position }),
      ),
    );
  }

  createButton(pageId: string, input: CreateButtonInput): Button {
    this.requireCell({ ...input, pageId });
    if (this.repository.findButtonAt({ ...input, pageId })) {
      throw new ApiException('CONFLICT', 'The cell already has a button');
    }
    const button = { ...input, id: randomUUID(), pageId };
    this.change(() => this.repository.insertButton(button));
    return this.requireButton(button.id);
  }

  updateButton(id: string, input: UpdateButtonInput): Button {
    this.requireButton(id);
    this.change(() => this.repository.updateButton(id, input));
    return this.requireButton(id);
  }

  /** Se a célula de destino tiver um botão, os dois trocam de lugar. */
  moveButton(id: string, target: MoveButtonInput): Button {
    const { pageId, row, col } = this.requireButton(id);
    this.requireCell(target);
    const other = this.repository.findButtonAt(target);
    if (other?.id === id) return other;

    this.change(() => {
      // O índice único não aceita dois botões na mesma célula, nem por um instante.
      if (other) this.repository.updateButton(other.id, { row: -1 });
      this.repository.updateButton(id, target);
      if (other) this.repository.updateButton(other.id, { pageId, row, col });
    });
    return this.requireButton(id);
  }

  deleteButton(id: string): void {
    this.requireButton(id);
    this.change(() => this.repository.deleteButton(id));
  }

  private change(run: () => void): void {
    const revision = this.getRevision() + 1;
    this.repository.transaction(() => {
      run();
      this.repository.setRevision(revision);
    });
    this.changed.next(revision);
  }

  /** Só no primeiro uso: depois disso, o deck é do usuário. */
  private createDefaultDeck(): void {
    if (this.repository.getRevision() !== undefined) return;
    this.repository.transaction(() => {
      for (const page of DEFAULT_LAYOUT.pages) {
        this.repository.insertPage(page);
        for (const button of page.buttons) this.repository.insertButton(button);
      }
      this.repository.setRevision(DEFAULT_LAYOUT.revision);
    });
  }

  private pageWithButtons(id: string): Page {
    return {
      ...this.requirePage(id),
      buttons: this.repository.listButtons(id),
    };
  }

  private requirePage(id: string): PageFields {
    const page = this.repository.findPage(id);
    if (!page) throw new ApiException('NOT_FOUND', 'Unknown page');
    return page;
  }

  private requireButton(id: string): Button {
    const button = this.repository.findButton(id);
    if (!button) throw new ApiException('NOT_FOUND', 'Unknown button');
    return button;
  }

  private requireCell({ pageId, row, col }: Cell): void {
    const page = this.requirePage(pageId);
    if (row >= page.rows || col >= page.cols) {
      throw new ApiException('VALIDATION_ERROR', 'Cell outside the page grid');
    }
  }
}

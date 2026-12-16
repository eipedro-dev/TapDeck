import { Inject, Injectable } from '@nestjs/common';
import type { Button, Page } from '@tapdeck/shared';
import { and, asc, count, eq, max } from 'drizzle-orm';
import { fromAppearanceRow, toIconRow } from '../database/appearance';
import {
  type AppDatabase,
  DATABASE,
  readSetting,
  writeSetting,
} from '../database/database';
import { buttons, pages } from '../database/schema';

export type PageFields = Omit<Page, 'buttons'>;
export type Cell = Pick<Button, 'pageId' | 'row' | 'col'>;

function toButton(row: typeof buttons.$inferSelect): Button {
  return {
    id: row.id,
    pageId: row.pageId,
    row: row.row,
    col: row.col,
    label: row.label,
    ...fromAppearanceRow(row),
    action: row.action,
    ...(row.libraryKey && { libraryKey: row.libraryKey }),
  };
}

const toPage = (row: typeof pages.$inferSelect): PageFields => ({
  id: row.id,
  name: row.name,
  rows: row.rows,
  cols: row.cols,
  position: row.position,
});

/** Páginas e botões no SQLite. As regras ficam em `LayoutService`. */
@Injectable()
export class LayoutRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  /** Tudo ou nada. O driver é síncrono: as chamadas abaixo entram na mesma transação. */
  transaction<T>(run: () => T): T {
    return this.db.transaction(run);
  }

  /** `undefined` antes do primeiro uso. */
  getRevision(): number | undefined {
    const value = readSetting(this.db, 'layout_revision');
    return value === undefined ? undefined : Number(value);
  }

  setRevision(revision: number): void {
    writeSetting(this.db, 'layout_revision', String(revision));
  }

  listPages(): PageFields[] {
    return this.db
      .select()
      .from(pages)
      .orderBy(asc(pages.position))
      .all()
      .map(toPage);
  }

  findPage(id: string): PageFields | undefined {
    const row = this.db.select().from(pages).where(eq(pages.id, id)).get();
    return row && toPage(row);
  }

  countPages(): number {
    return this.db.select({ value: count() }).from(pages).get()?.value ?? 0;
  }

  nextPosition(): number {
    const last = this.db
      .select({ value: max(pages.position) })
      .from(pages)
      .get()?.value;
    return (last ?? -1) + 1;
  }

  insertPage({ id, name, rows, cols, position }: PageFields): void {
    const now = Date.now();
    const page = { id, name, rows, cols, position };
    this.db
      .insert(pages)
      .values({ ...page, createdAt: now, updatedAt: now })
      .run();
  }

  updatePage(id: string, fields: Partial<Omit<PageFields, 'id'>>): void {
    this.db
      .update(pages)
      .set({ ...fields, updatedAt: Date.now() })
      .where(eq(pages.id, id))
      .run();
  }

  /** Os botões da página saem junto (ON DELETE CASCADE). */
  deletePage(id: string): void {
    this.db.delete(pages).where(eq(pages.id, id)).run();
  }

  listButtons(pageId?: string): Button[] {
    return this.db
      .select()
      .from(buttons)
      .where(pageId === undefined ? undefined : eq(buttons.pageId, pageId))
      .orderBy(asc(buttons.row), asc(buttons.col))
      .all()
      .map(toButton);
  }

  findButton(id: string): Button | undefined {
    const row = this.db.select().from(buttons).where(eq(buttons.id, id)).get();
    return row && toButton(row);
  }

  findButtonAt({ pageId, row, col }: Cell): Button | undefined {
    const found = this.db
      .select()
      .from(buttons)
      .where(
        and(
          eq(buttons.pageId, pageId),
          eq(buttons.row, row),
          eq(buttons.col, col),
        ),
      )
      .get();
    return found && toButton(found);
  }

  insertButton({ icon, ...button }: Button): void {
    const now = Date.now();
    this.db
      .insert(buttons)
      .values({
        ...button,
        ...toIconRow(icon),
        createdAt: now,
        updatedAt: now,
      })
      .run();
  }

  /** Grava só os campos enviados. */
  updateButton(
    id: string,
    { icon, ...fields }: Partial<Omit<Button, 'id'>>,
  ): void {
    this.db
      .update(buttons)
      .set({ ...fields, ...(icon && toIconRow(icon)), updatedAt: Date.now() })
      .where(eq(buttons.id, id))
      .run();
  }

  deleteButton(id: string): void {
    this.db.delete(buttons).where(eq(buttons.id, id)).run();
  }
}

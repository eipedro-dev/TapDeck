import { Inject, Injectable } from '@nestjs/common';
import type { Button, Layout, Page } from '@tapdeck/shared';
import { and, asc, eq, sql } from 'drizzle-orm';
import { fromAppearanceRow, toIconRow } from '../database/appearance';
import {
  type AppDatabase,
  DATABASE,
  type Statement,
} from '../database/database';
import { buttons, pages, users } from '../database/schema';

export type PageFields = Omit<Page, 'buttons'>;
type ButtonRow = typeof buttons.$inferSelect;

/** Botões por comando: o SQLite limita quantos valores cabem em um só. */
const INSERT_CHUNK = 200;

const toButton = (row: ButtonRow): Button => ({
  id: row.id,
  pageId: row.pageId,
  row: row.row,
  col: row.col,
  label: row.label,
  ...fromAppearanceRow(row),
  action: row.action,
  ...(row.libraryKey && { libraryKey: row.libraryKey }),
});

const toLayout = (
  users: { revision: number }[],
  pageRows: (typeof pages.$inferSelect)[],
  buttonRows: ButtonRow[],
): Layout => ({
  revision: users[0]?.revision ?? 0,
  pages: pageRows.map(({ id, name, rows, cols, position }) => ({
    id,
    name,
    rows,
    cols,
    position,
    buttons: buttonRows.filter((row) => row.pageId === id).map(toButton),
  })),
});

/**
 * Páginas e botões de cada conta. Os métodos que mudam algo devolvem o comando, sem executar: quem
 * grava é `write`, tudo junto. Todos recebem o `userId` e só alcançam o que é dele.
 */
@Injectable()
export class LayoutRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  async read(userId: string): Promise<Layout> {
    return toLayout(...(await this.db.batch(this.snapshot(userId))));
  }

  /** Grava tudo ou nada, sobe a revisão e devolve o deck como ficou. */
  async write(userId: string, statements: Statement[]): Promise<Layout> {
    const raiseRevision = this.db
      .update(users)
      .set({ layoutRevision: sql`${users.layoutRevision} + 1` })
      .where(eq(users.id, userId));
    const results = await this.db.batch([
      raiseRevision,
      ...statements,
      ...this.snapshot(userId),
    ]);
    return toLayout(...(results.slice(-3) as Parameters<typeof toLayout>));
  }

  insertPages(userId: string, added: Page[]): Statement[] {
    const now = { createdAt: Date.now(), updatedAt: Date.now() };
    const rows = added.flatMap((page) =>
      page.buttons.map(({ icon, ...button }) => ({
        ...button,
        ...toIconRow(icon),
        userId,
        pageId: page.id,
        ...now,
      })),
    );
    const chunks = Array.from(
      { length: Math.ceil(rows.length / INSERT_CHUNK) },
      (_, index) =>
        rows.slice(index * INSERT_CHUNK, (index + 1) * INSERT_CHUNK),
    );
    return [
      this.db.insert(pages).values(
        added.map(({ id, name, rows: lines, cols, position }) => ({
          id,
          userId,
          name,
          rows: lines,
          cols,
          position,
          ...now,
        })),
      ),
      ...chunks.map((chunk) => this.db.insert(buttons).values(chunk)),
    ];
  }

  updatePage(
    userId: string,
    id: string,
    fields: Partial<Omit<PageFields, 'id'>>,
  ): Statement {
    return this.db
      .update(pages)
      .set({ ...fields, updatedAt: Date.now() })
      .where(and(eq(pages.userId, userId), eq(pages.id, id)));
  }

  deletePage(userId: string, id: string): Statement[] {
    return [
      this.db
        .delete(buttons)
        .where(and(eq(buttons.userId, userId), eq(buttons.pageId, id))),
      this.db
        .delete(pages)
        .where(and(eq(pages.userId, userId), eq(pages.id, id))),
    ];
  }

  deleteAll(userId: string): Statement[] {
    return [
      this.db.delete(buttons).where(eq(buttons.userId, userId)),
      this.db.delete(pages).where(eq(pages.userId, userId)),
    ];
  }

  insertButton(userId: string, { icon, ...button }: Button): Statement {
    const now = Date.now();
    return this.db.insert(buttons).values({
      ...button,
      ...toIconRow(icon),
      userId,
      createdAt: now,
      updatedAt: now,
    });
  }

  /** Grava só os campos enviados. */
  updateButton(
    userId: string,
    id: string,
    { icon, ...fields }: Partial<Omit<Button, 'id'>>,
  ): Statement {
    return this.db
      .update(buttons)
      .set({ ...fields, ...(icon && toIconRow(icon)), updatedAt: Date.now() })
      .where(and(eq(buttons.userId, userId), eq(buttons.id, id)));
  }

  deleteButton(userId: string, id: string): Statement {
    return this.db
      .delete(buttons)
      .where(and(eq(buttons.userId, userId), eq(buttons.id, id)));
  }

  /** As três consultas juntas: o deck nunca sai pela metade. */
  private snapshot(userId: string) {
    return [
      this.db
        .select({ revision: users.layoutRevision })
        .from(users)
        .where(eq(users.id, userId)),
      this.db
        .select()
        .from(pages)
        .where(eq(pages.userId, userId))
        .orderBy(asc(pages.position)),
      this.db
        .select()
        .from(buttons)
        .where(eq(buttons.userId, userId))
        .orderBy(asc(buttons.row), asc(buttons.col)),
    ] as const;
  }
}

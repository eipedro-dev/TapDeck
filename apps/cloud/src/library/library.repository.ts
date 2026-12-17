import { Inject, Injectable } from '@nestjs/common';
import type { LibraryItem } from '@tapdeck/shared';
import {
  and,
  asc,
  count,
  eq,
  inArray,
  isNull,
  max,
  notInArray,
  or,
} from 'drizzle-orm';
import { fromAppearanceRow, toIconRow } from '../database/appearance';
import {
  type AppDatabase,
  DATABASE,
  type Statement,
  writeAll,
} from '../database/database';
import { buttons, libraryFavorites, libraryItems } from '../database/schema';

type Row = typeof libraryItems.$inferSelect;

const toItem = (row: Row, favorite: boolean): LibraryItem => ({
  key: row.key,
  name: row.name,
  description: row.description,
  category: row.category,
  ...fromAppearanceRow(row),
  action: row.action,
  template: row.template,
  custom: row.userId !== null,
  favorite,
});

const toRow = (
  { icon, custom: _custom, favorite: _favorite, ...item }: LibraryItem,
  userId: string | null,
  position: number,
) => ({
  ...item,
  ...toIconRow(icon),
  gradient: item.gradient ?? false,
  labelColor: item.labelColor ?? null,
  userId,
  position,
});

/** Itens padrão, iguais para todos, e os personalizados e favoritos de cada conta. */
@Injectable()
export class LibraryRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  async list(userId: string, key?: string): Promise<LibraryItem[]> {
    const rows = await this.db
      .select({ item: libraryItems, favorite: libraryFavorites.itemKey })
      .from(libraryItems)
      .leftJoin(
        libraryFavorites,
        and(
          eq(libraryFavorites.itemKey, libraryItems.key),
          eq(libraryFavorites.userId, userId),
        ),
      )
      .where(
        and(
          or(isNull(libraryItems.userId), eq(libraryItems.userId, userId)),
          key === undefined ? undefined : eq(libraryItems.key, key),
        ),
      )
      // Os padrões (sem dono) vêm antes: o SQLite ordena os vazios primeiro.
      .orderBy(asc(libraryItems.userId), asc(libraryItems.position));
    return rows.map(({ item, favorite }) => toItem(item, favorite !== null));
  }

  async find(userId: string, key: string): Promise<LibraryItem | undefined> {
    const [item] = await this.list(userId, key);
    return item;
  }

  async summary(userId: string): Promise<{ total: number; next: number }> {
    const [row] = await this.db
      .select({ total: count(), last: max(libraryItems.position) })
      .from(libraryItems)
      .where(eq(libraryItems.userId, userId));
    return { total: row?.total ?? 0, next: (row?.last ?? -1) + 1 };
  }

  insert(userId: string, items: LibraryItem[], firstPosition = 0): Statement[] {
    return items.map((item, index) =>
      this.db
        .insert(libraryItems)
        .values(toRow(item, userId, firstPosition + index)),
    );
  }

  /** Grava só os campos enviados. */
  async update(
    userId: string,
    key: string,
    { icon, ...fields }: Partial<Omit<LibraryItem, 'key'>>,
  ): Promise<void> {
    await this.db
      .update(libraryItems)
      .set({ ...fields, ...(icon && toIconRow(icon)) })
      .where(and(eq(libraryItems.userId, userId), eq(libraryItems.key, key)));
  }

  async delete(userId: string, key: string): Promise<void> {
    await this.db
      .delete(libraryItems)
      .where(and(eq(libraryItems.userId, userId), eq(libraryItems.key, key)));
  }

  /** Apaga os personalizados e os favoritos da conta. */
  deleteAll(userId: string): Statement[] {
    return [
      this.db
        .delete(libraryFavorites)
        .where(eq(libraryFavorites.userId, userId)),
      this.db.delete(libraryItems).where(eq(libraryItems.userId, userId)),
    ];
  }

  addFavorites(userId: string, keys: string[]): Statement[] {
    return keys.map((itemKey) =>
      this.db
        .insert(libraryFavorites)
        .values({ userId, itemKey })
        .onConflictDoNothing(),
    );
  }

  removeFavorite(userId: string, itemKey: string): Statement {
    return this.db
      .delete(libraryFavorites)
      .where(
        and(
          eq(libraryFavorites.userId, userId),
          eq(libraryFavorites.itemKey, itemKey),
        ),
      );
  }

  write(statements: Statement[]): Promise<void> {
    return writeAll(this.db, statements);
  }

  /**
   * Deixa os itens padrão iguais aos do código, sem mexer no que é das contas. Um item que saiu da
   * biblioteca continua funcionando no deck, só perde a ligação com ela.
   */
  async syncDefaults(items: readonly LibraryItem[]): Promise<void> {
    const removed = and(
      isNull(libraryItems.userId),
      notInArray(
        libraryItems.key,
        items.map((item) => item.key),
      ),
    );
    await this.write([
      this.db
        .update(buttons)
        .set({ libraryKey: null })
        .where(
          inArray(
            buttons.libraryKey,
            this.db
              .select({ key: libraryItems.key })
              .from(libraryItems)
              .where(removed),
          ),
        ),
      this.db.delete(libraryItems).where(removed),
      ...items.map((item, position) => {
        const { key, ...set } = toRow(item, null, position);
        return this.db
          .insert(libraryItems)
          .values({ key, ...set })
          .onConflictDoUpdate({ target: libraryItems.key, set });
      }),
    ]);
  }
}

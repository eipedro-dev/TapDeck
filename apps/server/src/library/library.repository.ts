import { Inject, Injectable } from '@nestjs/common';
import type { LibraryItem } from '@tapdeck/shared';
import { and, asc, eq, inArray, max, notInArray } from 'drizzle-orm';
import { fromAppearanceRow, toIconRow } from '../database/appearance';
import { type AppDatabase, DATABASE } from '../database/database';
import { buttons, libraryItems } from '../database/schema';

const toItem = (row: typeof libraryItems.$inferSelect): LibraryItem => ({
  key: row.key,
  name: row.name,
  description: row.description,
  category: row.category,
  ...fromAppearanceRow(row),
  action: row.action,
  template: row.template,
  custom: row.custom,
  favorite: row.favorite,
});

@Injectable()
export class LibraryRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  list(): LibraryItem[] {
    return this.db
      .select()
      .from(libraryItems)
      .orderBy(asc(libraryItems.custom), asc(libraryItems.position))
      .all()
      .map(toItem);
  }

  find(key: string): LibraryItem | undefined {
    const row = this.db
      .select()
      .from(libraryItems)
      .where(eq(libraryItems.key, key))
      .get();
    return row && toItem(row);
  }

  /**
   * Deixa os itens padrão iguais aos do código, sem mexer em personalizados e favoritos. Um item
   * que saiu da biblioteca continua funcionando no deck, só perde a ligação com ela.
   */
  syncDefaults(items: readonly LibraryItem[]): void {
    this.db.transaction((tx) => {
      const removed = tx
        .delete(libraryItems)
        .where(
          and(
            eq(libraryItems.custom, false),
            notInArray(
              libraryItems.key,
              items.map((item) => item.key),
            ),
          ),
        )
        .returning({ key: libraryItems.key })
        .all()
        .map(({ key }) => key);
      tx.update(buttons)
        .set({ libraryKey: null })
        .where(inArray(buttons.libraryKey, removed))
        .run();
      items.forEach(({ icon, ...item }, position) => {
        const row = {
          ...item,
          ...toIconRow(icon),
          gradient: item.gradient ?? false,
          labelColor: item.labelColor ?? null,
          position,
        };
        const { key: _key, favorite: _favorite, ...set } = row;
        tx.insert(libraryItems)
          .values(row)
          .onConflictDoUpdate({ target: libraryItems.key, set })
          .run();
      });
    });
  }

  insert({ icon, ...item }: LibraryItem): void {
    const last = this.db
      .select({ value: max(libraryItems.position) })
      .from(libraryItems)
      .get()?.value;
    this.db
      .insert(libraryItems)
      .values({ ...item, ...toIconRow(icon), position: (last ?? -1) + 1 })
      .run();
  }

  /** Grava só os campos enviados. */
  update(
    key: string,
    { icon, ...fields }: Partial<Omit<LibraryItem, 'key'>>,
  ): void {
    this.db
      .update(libraryItems)
      .set({ ...fields, ...(icon && toIconRow(icon)) })
      .where(eq(libraryItems.key, key))
      .run();
  }

  delete(key: string): void {
    this.db.delete(libraryItems).where(eq(libraryItems.key, key)).run();
  }
}

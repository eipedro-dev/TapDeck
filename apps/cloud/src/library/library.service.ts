import { Injectable, type OnModuleInit } from '@nestjs/common';
import { ApiException } from '@tapdeck/server-common';
import {
  ACCOUNT_LIMITS,
  type CreateLibraryItemInput,
  LIBRARY,
  type LibraryItem,
  type UpdateLibraryItemInput,
} from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import { KeyedQueue } from '../common/keyed-queue';
import type { Statement } from '../database/database';
import { LibraryRepository } from './library.repository';

const toCustom = (item: CreateLibraryItemInput): LibraryItem => ({
  ...item,
  key: randomUUID(),
  template: null,
  custom: true,
  favorite: false,
});

/** Biblioteca padrão, botões personalizados e favoritos. */
@Injectable()
export class LibraryService implements OnModuleInit {
  private readonly queue = new KeyedQueue();

  constructor(private readonly repository: LibraryRepository) {}

  onModuleInit(): Promise<void> {
    return this.repository.syncDefaults(LIBRARY);
  }

  list(userId: string): Promise<LibraryItem[]> {
    return this.repository.list(userId);
  }

  create(userId: string, input: CreateLibraryItemInput): Promise<LibraryItem> {
    return this.queue.run(userId, async () => {
      const { total, next } = await this.repository.summary(userId);
      if (total >= ACCOUNT_LIMITS.customButtons) {
        throw new ApiException('CONFLICT', 'Too many custom buttons');
      }
      const item = toCustom(input);
      await this.repository.write(this.repository.insert(userId, [item], next));
      return this.require(userId, item.key);
    });
  }

  /** Os botões que já estão no deck são cópias: não mudam junto. */
  async update(
    userId: string,
    key: string,
    input: UpdateLibraryItemInput,
  ): Promise<LibraryItem> {
    await this.requireCustom(userId, key);
    if (Object.keys(input).length > 0) {
      await this.repository.update(userId, key, input);
    }
    return this.require(userId, key);
  }

  async delete(userId: string, key: string): Promise<void> {
    await this.requireCustom(userId, key);
    await this.repository.delete(userId, key);
  }

  async setFavorite(
    userId: string,
    key: string,
    favorite: boolean,
  ): Promise<void> {
    await this.require(userId, key);
    await this.repository.write(
      favorite
        ? this.repository.addFavorites(userId, [key])
        : [this.repository.removeFavorite(userId, key)],
    );
  }

  /**
   * Comandos que trocam os personalizados e os favoritos pelos de um backup. Os personalizados
   * ganham chaves novas; `keys` leva da chave do arquivo à chave na conta.
   */
  replaceItems(
    userId: string,
    customButtons: LibraryItem[],
    favorites: string[],
  ): { statements: Statement[]; keys: Map<string, string> } {
    const keys = new Map(LIBRARY.map(({ key }) => [key, key]));
    const items = customButtons.flatMap(({ key, action, ...item }) => {
      if (!action) return [];
      const custom = toCustom({ ...item, action });
      keys.set(key, custom.key);
      return [custom];
    });
    const known = favorites.flatMap((key) => keys.get(key) ?? []);
    return {
      statements: [
        ...this.repository.deleteAll(userId),
        ...this.repository.insert(userId, items),
        ...this.repository.addFavorites(userId, known),
      ],
      keys,
    };
  }

  private async require(userId: string, key: string): Promise<LibraryItem> {
    const item = await this.repository.find(userId, key);
    if (!item) throw new ApiException('NOT_FOUND', 'Unknown library item');
    return item;
  }

  private async requireCustom(userId: string, key: string): Promise<void> {
    if (!(await this.require(userId, key)).custom) {
      throw new ApiException('FORBIDDEN', 'Default items cannot be changed');
    }
  }
}

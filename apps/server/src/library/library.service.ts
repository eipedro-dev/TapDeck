import { Injectable } from '@nestjs/common';
import {
  type CreateLibraryItemInput,
  LIBRARY,
  type LibraryItem,
  type UpdateLibraryItemInput,
} from '@tapdeck/shared';
import { randomUUID } from 'node:crypto';
import { ApiException } from '../common/api-exception';
import { LibraryRepository } from './library.repository';

/** Biblioteca padrão, botões personalizados e favoritos. */
@Injectable()
export class LibraryService {
  constructor(private readonly repository: LibraryRepository) {
    repository.syncDefaults(LIBRARY);
  }

  list(): LibraryItem[] {
    return this.repository.list();
  }

  create(input: CreateLibraryItemInput): LibraryItem {
    const item: LibraryItem = {
      ...input,
      key: randomUUID(),
      template: null,
      custom: true,
      favorite: false,
    };
    this.repository.insert(item);
    return this.require(item.key);
  }

  /** Os botões que já estão no deck são cópias: não mudam junto. */
  update(key: string, input: UpdateLibraryItemInput): LibraryItem {
    this.requireCustom(key);
    if (Object.keys(input).length > 0) this.repository.update(key, input);
    return this.require(key);
  }

  delete(key: string): void {
    this.requireCustom(key);
    this.repository.delete(key);
  }

  setFavorite(key: string, favorite: boolean): void {
    this.require(key);
    this.repository.update(key, { favorite });
  }

  private require(key: string): LibraryItem {
    const item = this.repository.find(key);
    if (!item) throw new ApiException('NOT_FOUND', 'Unknown library item');
    return item;
  }

  private requireCustom(key: string): void {
    if (!this.require(key).custom) {
      throw new ApiException('FORBIDDEN', 'Default items cannot be changed');
    }
  }
}

import type {
  Action,
  ActionType,
  ErrorCode,
  IconRef,
  LabelColor,
  LibraryCategory,
  LibraryItem,
} from '@tapdeck/shared';
import {
  index,
  integer,
  sqliteTable,
  text,
  unique,
} from 'drizzle-orm/sqlite-core';

// Mudou algo aqui? Gere a migration com `pnpm --filter @tapdeck/server db:generate`.

const createdAt = integer('created_at').notNull();
const updatedAt = integer('updated_at').notNull();

/** Aparência comum a um botão do deck e a um item da biblioteca. */
const appearance = {
  iconKind: text('icon_kind').$type<IconRef['kind']>().notNull(),
  /** Chave do ícone ou id da imagem, conforme `iconKind`. */
  iconRef: text('icon_ref').notNull(),
  color: text('color').notNull(),
  gradient: integer('gradient', { mode: 'boolean' }).notNull().default(false),
  labelColor: text('label_color').$type<LabelColor>(),
};

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const pages = sqliteTable('pages', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  rows: integer('rows').notNull(),
  cols: integer('cols').notNull(),
  position: integer('position').notNull(),
  createdAt,
  updatedAt,
});

export const buttons = sqliteTable(
  'buttons',
  {
    id: text('id').primaryKey(),
    pageId: text('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    row: integer('row').notNull(),
    col: integer('col').notNull(),
    label: text('label').notNull(),
    ...appearance,
    action: text('action_json', { mode: 'json' }).$type<Action>().notNull(),
    libraryKey: text('library_key'),
    createdAt,
    updatedAt,
  },
  (table) => [unique('buttons_cell').on(table.pageId, table.row, table.col)],
);

export const libraryItems = sqliteTable('library_items', {
  key: text('key').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  category: text('category').$type<LibraryCategory>().notNull(),
  ...appearance,
  action: text('action_json', { mode: 'json' }).$type<Action>(),
  template: text('template').$type<NonNullable<LibraryItem['template']>>(),
  custom: integer('custom', { mode: 'boolean' }).notNull(),
  favorite: integer('favorite', { mode: 'boolean' }).notNull().default(false),
  position: integer('position').notNull(),
});

export const devices = sqliteTable('devices', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  createdAt,
  lastSeenAt: integer('last_seen_at'),
  /** O aparelho revogado continua na tabela para a atividade saber o nome dele. */
  revokedAt: integer('revoked_at'),
});

export const adminSessions = sqliteTable('admin_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  createdAt,
  expiresAt: integer('expires_at').notNull(),
});

export const actionLogs = sqliteTable(
  'action_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    deviceId: text('device_id'),
    buttonId: text('button_id'),
    buttonLabel: text('button_label').notNull(),
    actionType: text('action_type').$type<ActionType>().notNull(),
    ok: integer('ok', { mode: 'boolean' }).notNull(),
    errorCode: text('error_code').$type<ErrorCode>(),
    durationMs: integer('duration_ms'),
    at: integer('at').notNull(),
  },
  (table) => [index('action_logs_at').on(table.at)],
);

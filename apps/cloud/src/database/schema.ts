import type {
  AccountRole,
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
  primaryKey,
  sqliteTable,
  text,
  unique,
} from 'drizzle-orm/sqlite-core';

// Mudou algo aqui? Gere a migration com `pnpm --filter @tapdeck/cloud db:generate`.
// Tudo o que é de uma conta tem `user_id`, e toda consulta filtra por ele.

const createdAt = integer('created_at').notNull();
const updatedAt = integer('updated_at').notNull();
const id = text('id').primaryKey();

export const users = sqliteTable('users', {
  id,
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').$type<AccountRole>().notNull(),
  /** Sobe a cada mudança no deck da conta. */
  layoutRevision: integer('layout_revision').notNull().default(1),
  createdAt,
});

const userId = text('user_id')
  .notNull()
  .references(() => users.id, { onDelete: 'cascade' });

export const invites = sqliteTable('invites', {
  id,
  codeHash: text('code_hash').notNull().unique(),
  createdBy: text('created_by')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  createdAt,
  expiresAt: integer('expires_at').notNull(),
  usedBy: text('used_by').references(() => users.id, { onDelete: 'cascade' }),
});

export const devices = sqliteTable(
  'devices',
  {
    id,
    userId,
    name: text('name').notNull(),
    /** Token que o celular mostra ao PC. Os PCs da conta recebem este hash. */
    tokenHash: text('token_hash').notNull().unique(),
    createdAt,
    lastSeenAt: integer('last_seen_at'),
    /** O aparelho revogado continua na tabela para a atividade saber o nome dele. */
    revokedAt: integer('revoked_at'),
  },
  (table) => [index('devices_user').on(table.userId)],
);

export const sessions = sqliteTable(
  'sessions',
  {
    id,
    userId,
    /** Preenchido na sessão de um celular; vazio na do navegador. */
    deviceId: text('device_id').references(() => devices.id, {
      onDelete: 'cascade',
    }),
    /** Hash do refresh atual: ele troca a cada uso. */
    refreshHash: text('refresh_hash').notNull(),
    createdAt,
    expiresAt: integer('expires_at').notNull(),
  },
  (table) => [index('sessions_user').on(table.userId)],
);

/** Um pedido por conta: pedir de novo invalida o link anterior. */
export const passwordResets = sqliteTable('password_resets', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: integer('expires_at').notNull(),
});

export const pcs = sqliteTable(
  'pcs',
  {
    id,
    userId,
    name: text('name').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    /** Endereço na rede local, para o celular. */
    host: text('host'),
    port: integer('port'),
    version: text('version'),
    createdAt,
    lastSeenAt: integer('last_seen_at'),
  },
  (table) => [index('pcs_user').on(table.userId)],
);

/** Aparência comum a um botão do deck e a um item da biblioteca. */
const appearance = {
  iconKind: text('icon_kind').$type<IconRef['kind']>().notNull(),
  /** Chave do ícone ou id da imagem, conforme `iconKind`. */
  iconRef: text('icon_ref').notNull(),
  color: text('color').notNull(),
  gradient: integer('gradient', { mode: 'boolean' }).notNull().default(false),
  labelColor: text('label_color').$type<LabelColor>(),
};

export const pages = sqliteTable(
  'pages',
  {
    id,
    userId,
    name: text('name').notNull(),
    rows: integer('rows').notNull(),
    cols: integer('cols').notNull(),
    position: integer('position').notNull(),
    createdAt,
    updatedAt,
  },
  (table) => [index('pages_user').on(table.userId)],
);

export const buttons = sqliteTable(
  'buttons',
  {
    id,
    userId,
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
  (table) => [
    unique('buttons_cell').on(table.pageId, table.row, table.col),
    index('buttons_user').on(table.userId),
  ],
);

export const libraryItems = sqliteTable(
  'library_items',
  {
    key: text('key').primaryKey(),
    /** Dono do botão personalizado. Vazio nos itens padrão, que são de todos. */
    userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').notNull(),
    category: text('category').$type<LibraryCategory>().notNull(),
    ...appearance,
    action: text('action_json', { mode: 'json' }).$type<Action>(),
    template: text('template').$type<NonNullable<LibraryItem['template']>>(),
    position: integer('position').notNull(),
  },
  (table) => [index('library_items_user').on(table.userId)],
);

export const libraryFavorites = sqliteTable(
  'library_favorites',
  {
    userId,
    itemKey: text('item_key')
      .notNull()
      .references(() => libraryItems.key, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.userId, table.itemKey] })],
);

export const actionLogs = sqliteTable(
  'action_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId,
    /** Id dado pelo PC: reenviar o mesmo toque não cria outra linha. */
    eventId: text('event_id').notNull(),
    deviceId: text('device_id').notNull(),
    buttonId: text('button_id').notNull(),
    buttonLabel: text('button_label').notNull(),
    actionType: text('action_type').$type<ActionType>().notNull(),
    ok: integer('ok', { mode: 'boolean' }).notNull(),
    errorCode: text('error_code').$type<ErrorCode>(),
    durationMs: integer('duration_ms').notNull(),
    at: integer('at').notNull(),
  },
  (table) => [
    unique('action_logs_event').on(table.userId, table.eventId),
    index('action_logs_at').on(table.at),
  ],
);

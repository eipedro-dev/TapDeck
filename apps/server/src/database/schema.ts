import type { PcActivity } from '@tapdeck/shared';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Mudou algo aqui? Gere a migration com `pnpm --filter @tapdeck/server db:generate`.

/** O vínculo com a conta e a cópia do deck (`database/link-store.ts`). */
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

/** Toques que a nuvem ainda não recebeu. Saem daqui assim que ela confirma. */
export const activityOutbox = sqliteTable('activity_outbox', {
  seq: integer('seq').primaryKey({ autoIncrement: true }),
  entry: text('entry_json', { mode: 'json' }).$type<PcActivity>().notNull(),
});

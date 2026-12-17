import { z } from 'zod';
import { Id, PageSchema } from './layout';
import { LibraryItemSchema } from './library';

/** Limites por conta: folgados para uso real, curtos para abuso. */
export const ACCOUNT_LIMITS = { pages: 50, customButtons: 200 } as const;

export const BACKUP_VERSION = 2;

/** Arquivo de "Exportar backup". Ao importar, as páginas do arquivo substituem as atuais. */
export const DeckBackup = z.object({
  version: z.literal(BACKUP_VERSION),
  pages: z.array(PageSchema).min(1).max(ACCOUNT_LIMITS.pages),
  customButtons: z.array(LibraryItemSchema).max(ACCOUNT_LIMITS.customButtons),
  favorites: z.array(Id).max(500),
});
export type DeckBackup = z.infer<typeof DeckBackup>;

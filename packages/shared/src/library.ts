import { z } from 'zod';
import { ActionSchema } from './actions';
import { ButtonBase, Id } from './layout';

export const LibraryCategory = z.enum(['apps', 'audio_system', 'games', 'tools']);
export type LibraryCategory = z.infer<typeof LibraryCategory>;

/** Item da biblioteca: um botão pronto da casa ou um personalizado pelo usuário. */
export const LibraryItemSchema = z.object({
  key: Id,
  name: ButtonBase.shape.label,
  description: z.string().trim().max(80),
  category: LibraryCategory,
  icon: ButtonBase.shape.icon,
  color: ButtonBase.shape.color,
  gradient: ButtonBase.shape.gradient,
  labelColor: ButtonBase.shape.labelColor,
  /** `null` nos modelos, que pedem um dado ao adicionar (app ou site). */
  action: ActionSchema.nullable(),
  template: z.enum(['app', 'url']).nullable(),
  /** Criado pelo usuário: só estes podem ser editados ou excluídos. */
  custom: z.boolean(),
  favorite: z.boolean(),
});
export type LibraryItem = z.infer<typeof LibraryItemSchema>;

export const CreateLibraryItemInput = LibraryItemSchema.pick({
  name: true,
  description: true,
  category: true,
  icon: true,
  color: true,
  gradient: true,
  labelColor: true,
}).extend({ action: ActionSchema });
export type CreateLibraryItemInput = z.infer<typeof CreateLibraryItemInput>;

export const UpdateLibraryItemInput = CreateLibraryItemInput.partial();
export type UpdateLibraryItemInput = z.infer<typeof UpdateLibraryItemInput>;

export const FavoriteInput = z.object({ favorite: z.boolean() });
export type FavoriteInput = z.infer<typeof FavoriteInput>;

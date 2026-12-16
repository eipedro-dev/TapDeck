import { z } from 'zod';
import { ActionSchema } from './actions';

/** Limites da grade em colunas × linhas (PRD: mínimo 2×3; máximo sugerido 8×12; padrão 4×3). */
export const GRID_LIMITS = {
  minCols: 2,
  minRows: 3,
  maxCols: 8,
  maxRows: 12,
  defaultCols: 4,
  defaultRows: 3,
} as const;

export const DEFAULT_BUTTON_COLOR = '#333333';
/** Fundo dos botões com logotipo: escuro, para as cores de cada marca aparecerem (DESIGN §6). */
export const LOGO_BUTTON_COLOR = '#191919';

export const Id = z.string().min(1).max(64);
export const HexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

export const IconRef = z.discriminatedUnion('kind', [
  // `key` é uma chave do icon-registry; chave desconhecida cai no ícone padrão.
  z.object({ kind: z.literal('builtin'), key: z.string().min(1).max(64) }).strict(),
  z.object({ kind: z.literal('image'), assetId: Id }).strict(),
]);
export type IconRef = z.infer<typeof IconRef>;

/** Cor do nome do botão. Sem valor, cada app escolhe a de maior contraste com o fundo. */
export const LabelColor = z.enum(['black', 'white']);
export type LabelColor = z.infer<typeof LabelColor>;

export const ButtonBase = z.object({
  id: Id,
  pageId: Id,
  row: z.number().int().min(0),
  col: z.number().int().min(0),
  label: z.string().trim().min(1).max(24),
  icon: IconRef,
  color: HexColor,
  /** Usa o gradiente de marca como fundo no lugar de `color` (DESIGN §2.2). */
  gradient: z.boolean().optional(),
  labelColor: LabelColor.optional(),
  action: ActionSchema,
  libraryKey: z.string().max(64).optional(),
});
export const ButtonSchema = ButtonBase;
export type Button = z.infer<typeof ButtonSchema>;

export const PageBase = z.object({
  id: Id,
  name: z.string().trim().min(1).max(32),
  rows: z.number().int().min(GRID_LIMITS.minRows).max(GRID_LIMITS.maxRows),
  cols: z.number().int().min(GRID_LIMITS.minCols).max(GRID_LIMITS.maxCols),
  position: z.number().int().min(0),
  buttons: z.array(ButtonSchema),
});

/** Um botão precisa caber na grade e duas células não podem ter o mesmo botão. */
export const PageSchema = PageBase.superRefine((page, ctx) => {
  const seen = new Set<string>();
  page.buttons.forEach((button, index) => {
    if (button.row >= page.rows || button.col >= page.cols) {
      ctx.addIssue({
        code: 'custom',
        path: ['buttons', index],
        message: 'button is outside the page grid',
      });
    }
    const cell = `${button.row}:${button.col}`;
    if (seen.has(cell)) {
      ctx.addIssue({
        code: 'custom',
        path: ['buttons', index],
        message: 'two buttons in the same cell',
      });
    }
    seen.add(cell);
  });
});
export type Page = z.infer<typeof PageBase>;

export const LayoutSchema = z.object({
  /** Sobe a cada mudança; usado para sincronizar e validar o cache. */
  revision: z.number().int().min(0),
  pages: z.array(PageSchema),
});
export type Layout = z.infer<typeof LayoutSchema>;

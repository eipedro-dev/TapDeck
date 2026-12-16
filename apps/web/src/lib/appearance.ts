import { isBrandIconKey, isDefaultLibraryKey, type Button, type LabelColor } from "@tapdeck/shared";
import { contrastRatio } from "./color";

/** O que define a cara de um botão, no deck ou na biblioteca. */
export type Appearance = Pick<Button, "icon" | "color" | "gradient" | "labelColor">;

export const buttonBackground = ({ color, gradient }: Pick<Appearance, "color" | "gradient">) =>
  gradient ? "var(--gradient-system)" : color;

// ---------- Cor do nome do botão ----------

export const LABEL_COLORS: Record<LabelColor, string> = { black: "#000000", white: "#FFFFFF" };

/** Contraste mínimo aceito para o nome do botão (texto de interface). */
export const LABEL_MIN_CONTRAST = 3;

/** Cores do gradiente oficial na região onde o nome aparece (parte inferior do botão). */
const GRADIENT_LABEL_REFERENCE = ["#C10801", "#E85002"] as const;

type LabelContext = Pick<Appearance, "color" | "gradient" | "labelColor">;

export function labelContrast(item: LabelContext, color: LabelColor): number {
  const backgrounds: readonly string[] = item.gradient ? GRADIENT_LABEL_REFERENCE : [item.color];
  return Math.min(
    ...backgrounds.map((background) => contrastRatio(LABEL_COLORS[color], background)),
  );
}

/** Padrão: branco (identidade atual do design); preto só quando o branco ficaria ilegível. */
export function resolveLabelColor(item: LabelContext): LabelColor {
  if (item.labelColor) return item.labelColor;
  return labelContrast(item, "white") >= LABEL_MIN_CONTRAST ? "white" : "black";
}

export function hasLowLabelContrast(item: LabelContext): boolean {
  return labelContrast(item, resolveLabelColor(item)) < LABEL_MIN_CONTRAST;
}

// ---------- Fundo fixo dos botões com logotipo oficial ----------

/** Veio de um botão personalizado da biblioteca? */
export const isCustomButton = ({ libraryKey }: Pick<Button, "libraryKey">): boolean =>
  libraryKey !== undefined && !isDefaultLibraryKey(libraryKey);

/**
 * Botões da biblioteca padrão com logotipo têm o fundo travado, para preservar a marca. Os
 * personalizados, não.
 */
export const isBackgroundLocked = ({
  icon,
  libraryKey,
}: Pick<Button, "icon" | "libraryKey">): boolean =>
  icon.kind === "builtin" && isBrandIconKey(icon.key) && isDefaultLibraryKey(libraryKey);

import { colors } from '@tapdeck/design-tokens';
import type { LabelColor } from '@tapdeck/shared';

/** Cor escolhida na central web. */
export const LABEL_COLORS: Record<LabelColor, string> = {
  black: colors.bg,
  white: colors.white,
};

function luminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * linear(value >> 16) +
    0.7152 * linear((value >> 8) & 255) +
    0.0722 * linear(value & 255)
  );
}

function contrastRatio(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Cor do nome e do ícone com mais contraste sobre a cor do botão (DESIGN §2.3.1). */
export function labelColorFor(background: string): string {
  return contrastRatio(colors.white, background) >= contrastRatio(colors.bg, background)
    ? colors.white
    : colors.bg;
}

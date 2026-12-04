/**
 * Fonte única dos tokens do Tapdeck (DESIGN.md).
 * Valores marcados como PROPOSTA ainda não existem no Design System e precisam de aprovação.
 */

export const colors = {
  // --- Design System ---
  brand: '#E85002', // Branding Orange
  bg: '#0A0A0A', // Primary
  white: '#F9F9F9',
  gray100: '#A7A7A7', // Light Gray
  gray500: '#646464', // Gray
  gray700: '#333333', // Dark Gray
  // --- PROPOSTA (DESIGN §2.3) ---
  surface: '#141414',
  surfaceRaised: '#1C1C1C',
  error: '#C10801',
  success: '#34B26B',
} as const;

/** Ordem visual (esquerda → direita) do gradiente de marca. Confirmar stops no Figma. */
export const gradientBrand = ['#D9C3AB', '#F16001', '#C10801', '#000000'] as const;

export const fonts = {
  sans: 'Jost',
  mono: 'JetBrains Mono',
  sansFallback: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  monoFallback: 'ui-monospace, "Cascadia Code", Consolas, monospace',
} as const;

export const text = {
  pageTitle: { size: 24, weight: 600, lineHeight: 1.25 },
  sectionTitle: { size: 18, weight: 600, lineHeight: 1.3 },
  body: { size: 14, weight: 400, lineHeight: 1.5 },
  secondary: { size: 13, weight: 400, lineHeight: 1.45 },
  caption: { size: 12, weight: 400, lineHeight: 1.4 },
  kpi: { size: 32, weight: 700, lineHeight: 1.1 },
} as const;

/** Escala de 4 pt (PROPOSTA). */
export const space = [0, 4, 8, 12, 16, 24, 32, 48] as const;

/** Raios observados na imagem do DS (confirmar). */
export const radius = { sm: 8, md: 12, lg: 20 } as const;

/** Durações em ms. */
export const motion = { pressIn: 80, pressOut: 160, success: 240, error: 280, page: 200 } as const;

export type ColorToken = keyof typeof colors;

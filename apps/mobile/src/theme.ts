import { text } from '@tapdeck/design-tokens';

/** No React Native cada peso é uma família; os nomes batem com os carregados em `app/_layout.tsx`. */
const JOST_BY_WEIGHT = {
  400: 'Jost_400Regular',
  600: 'Jost_600SemiBold',
} as const;

const jost = (token: { size: number; weight: 400 | 600; lineHeight: number }) => ({
  fontFamily: JOST_BY_WEIGHT[token.weight],
  fontSize: token.size,
  lineHeight: Math.round(token.size * token.lineHeight),
});

const mono = (token: { size: number; lineHeight: number }) => ({
  fontFamily: 'JetBrainsMono_400Regular',
  fontSize: token.size,
  lineHeight: Math.round(token.size * token.lineHeight),
});

export const typography = {
  pageTitle: jost(text.pageTitle),
  sectionTitle: jost(text.sectionTitle),
  body: jost(text.body),
  bodyStrong: jost({ ...text.body, weight: 600 }),
  secondary: jost(text.secondary),
  caption: jost(text.caption),
  /** Peso 600: legibilidade do nome sobre o gradiente (DESIGN §3). */
  buttonLabel: jost({ ...text.caption, weight: 600 }),
  // Mono só para dados: nome do PC, código de pareamento e número da célula (RULES §5).
  mono: mono(text.caption),
  monoLarge: mono(text.pageTitle),
  cellNumber: mono({ size: 9, lineHeight: 1.3 }),
} as const;

/** Alvo mínimo de toque (RNF-08). */
export const MIN_TOUCH_SIZE = 48;

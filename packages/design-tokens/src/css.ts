import { colors, fonts, gradientBrand, motion, radius, text } from './tokens';

const kebab = (s: string) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([a-z])([0-9])/g, '$1-$2')
    .toLowerCase();

/** Gradiente distribuído por igual até confirmar as posições reais dos stops. */
export function gradientCss(): string {
  const last = gradientBrand.length - 1;
  const stops = gradientBrand.map((c, i) => `${c} ${Math.round((i / last) * 100)}%`).join(', ');
  return `linear-gradient(90deg, ${stops})`;
}

function colorLines(prefix: string): string[] {
  return Object.entries(colors).map(([name, value]) => `  ${prefix}${kebab(name)}: ${value};`);
}

/** Variáveis CSS comuns (`:root`). */
export function cssVariables(): string {
  const lines = [
    ...colorLines('--color-'),
    `  --gradient-brand: ${gradientCss()};`,
    `  --font-sans: "${fonts.sans}", ${fonts.sansFallback};`,
    `  --font-mono: "${fonts.mono}", ${fonts.monoFallback};`,
    ...Object.entries(radius).map(([k, v]) => `  --radius-${k}: ${v}px;`),
    ...Object.entries(motion).map(([k, v]) => `  --motion-${kebab(k)}: ${v}ms;`),
    ...Object.entries(text).flatMap(([k, v]) => [
      `  --text-${kebab(k)}-size: ${v.size}px;`,
      `  --text-${kebab(k)}-weight: ${v.weight};`,
      `  --text-${kebab(k)}-line-height: ${v.lineHeight};`,
    ]),
  ];
  return `:root {\n${lines.join('\n')}\n  color-scheme: dark;\n}\n`;
}

/** Bloco `@theme` do Tailwind v4: gera utilitários como `bg-brand`, `text-gray-100`, `font-mono`. */
export function tailwindTheme(): string {
  const lines = [
    ...colorLines('--color-'),
    `  --font-sans: "${fonts.sans}", ${fonts.sansFallback};`,
    `  --font-mono: "${fonts.mono}", ${fonts.monoFallback};`,
    ...Object.entries(radius).map(([k, v]) => `  --radius-${k}: ${v}px;`),
  ];
  return `@theme {\n${lines.join('\n')}\n}\n`;
}

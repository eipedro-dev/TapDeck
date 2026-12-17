/**
 * Registro curado de ícones (DESIGN §6).
 * São chaves SEMÂNTICAS do Tapdeck, não nomes do Reicon: cada app mapeia chave → componente
 * Reicon (apps/web/src/lib/glyph-icons.ts e apps/mobile/src/components/icons.ts).
 */
export const GLYPH_ICON_KEYS = [
  // mídia
  'volume-up',
  'volume-down',
  'volume-mute',
  'play-pause',
  'skip-next',
  'skip-previous',
  'stop',
  'shuffle',
  'repeat',
  'playlist',
  // captura
  'screenshot',
  'crop',
  'record',
  'broadcast',
  'scene',
  'scissors',
  'gamepad',
  // sistema
  'lock',
  'moon',
  'desktop',
  'switch-window',
  'task-manager',
  'settings',
  'power',
  'refresh',
  // edição
  'copy',
  'paste',
  'undo',
  'redo',
  'emoji',
  'keyboard',
  // apps e web
  'folder',
  'calculator',
  'app-window',
  'globe',
  'link',
  'new-tab',
  'reopen-tab',
  'terminal',
  'code',
  // extras úteis
  'home',
  'search',
  'star',
  'heart',
  'music',
  'video',
  'camera',
  'mic',
  'mic-mute',
  'headphones',
  'monitor',
  'mail',
  'chat',
  'download',
  'timer',
  'rocket',
] as const;

export type GlyphIconKey = (typeof GLYPH_ICON_KEYS)[number];

/**
 * Logotipos. A chave é o nome do arquivo em `apps/web/public/assets/icons`, que é a fonte das
 * imagens; o celular usa cópias menores geradas por `pnpm build:brand-icons`.
 */
export const BRAND_ICON_NAMES = {
  googlechrome: 'Google Chrome',
  spotify: 'Spotify',
  notion: 'Notion',
  slack: 'Slack',
  discord: 'Discord',
  figma: 'Figma',
  microsoftword: 'Microsoft Word',
  microsoftexcel: 'Microsoft Excel',
  microsoftpowerpoint: 'Microsoft PowerPoint',
  whatsapp: 'WhatsApp',
  visualstudiocode: 'Visual Studio Code',
  github: 'GitHub',
  docker: 'Docker',
  steam: 'Steam',
  epicgames: 'Epic Games',
  valorant: 'Valorant',
  twitch: 'Twitch',
  youtube: 'YouTube',
  obsstudio: 'OBS Studio',
} as const;

export type BrandIconKey = keyof typeof BRAND_ICON_NAMES;

export const BRAND_ICON_KEYS = Object.keys(BRAND_ICON_NAMES) as BrandIconKey[];

export const ICON_KEYS = [...GLYPH_ICON_KEYS, ...BRAND_ICON_KEYS] as const;

export type IconKey = (typeof ICON_KEYS)[number];

export const DEFAULT_ICON_KEY: GlyphIconKey = 'app-window';

export function isGlyphIconKey(value: string): value is GlyphIconKey {
  return (GLYPH_ICON_KEYS as readonly string[]).includes(value);
}

export function isBrandIconKey(value: string): value is BrandIconKey {
  return (BRAND_ICON_KEYS as readonly string[]).includes(value);
}

export function isIconKey(value: string): value is IconKey {
  return isGlyphIconKey(value) || isBrandIconKey(value);
}

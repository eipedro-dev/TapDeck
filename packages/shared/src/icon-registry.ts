/**
 * Registro curado de ícones (DESIGN §6).
 * São chaves SEMÂNTICAS do Tapdeck, não nomes do Reicon: cada app mapeia chave → componente
 * Reicon (apps/web/src/shared/icons.ts e apps/mobile/src/components/icons.ts).
 * v0: o necessário para a biblioteca + alguns extras. Meta: 150–250 chaves até a T1.5.
 */
export const ICON_KEYS = [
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
  'keyboard',
  // apps e web
  'folder',
  'calculator',
  'app-window',
  'globe',
  'link',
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
  // marcas
  'chrome',
  'discord',
  'spotify',
  'figma',
  'docker',
] as const;

export type IconKey = (typeof ICON_KEYS)[number];

export const DEFAULT_ICON_KEY: IconKey = 'app-window';

export function isIconKey(value: string): value is IconKey {
  return (ICON_KEYS as readonly string[]).includes(value);
}

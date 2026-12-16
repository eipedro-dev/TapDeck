import type { Action, KeyName } from './actions';
import { LIBRARY } from './default-library';
import type { GlyphIconKey } from './icon-registry';
import { DEFAULT_BUTTON_COLOR, GRID_LIMITS, type Button, type Layout, type Page } from './layout';

const { defaultCols: COLS, defaultRows: ROWS } = GRID_LIMITS;

type ButtonSpec = Omit<Button, 'id' | 'pageId' | 'row' | 'col'>;

const hotkey = (...keys: KeyName[]): Action => ({ type: 'hotkey', keys });

/** Botão da biblioteca, com outro nome se o padrão for longo para a célula. */
function fromLibrary(key: string, overrides: Partial<ButtonSpec> = {}): ButtonSpec {
  const item = LIBRARY.find((entry) => entry.key === key);
  if (!item?.action) throw new Error(`Not a ready-to-use library item: ${key}`);
  const { name, icon, color, gradient, action } = item;
  return { label: name, icon, color, gradient, action, libraryKey: key, ...overrides };
}

const button = (label: string, icon: GlyphIconKey, action: Action, gradient = false) => ({
  label,
  icon: { kind: 'builtin' as const, key: icon },
  color: DEFAULT_BUTTON_COLOR,
  gradient,
  action,
});

const VOLUME_ROW: ButtonSpec[] = [
  fromLibrary('volume_down'),
  fromLibrary('volume_up'),
  fromLibrary('mute'),
  button('Silenciar mic.', 'mic-mute', hotkey('Win', 'Alt', 'K'), true),
];

const MAIN: ButtonSpec[] = [
  fromLibrary('googlechrome', { label: 'Chrome' }),
  fromLibrary('discord'),
  fromLibrary('spotify'),
  fromLibrary('steam'),
  fromLibrary('visualstudiocode', { label: 'VS Code' }),
  fromLibrary('figma'),
  fromLibrary('docker', { label: 'Docker' }),
  button(
    'Terminal',
    'terminal',
    {
      type: 'open_app',
      target: { kind: 'uwp', value: 'Microsoft.WindowsTerminal_8wekyb3d8bbwe!App' },
    },
    true,
  ),
  ...VOLUME_ROW,
];

const solid = { gradient: false };
const MEDIA: ButtonSpec[] = [
  fromLibrary('play_pause', solid),
  fromLibrary('previous_track', { ...solid, label: 'Anterior' }),
  fromLibrary('next_track', { ...solid, label: 'Próxima' }),
  fromLibrary('stop_media', solid),
  button('Aleatório', 'shuffle', hotkey('Ctrl', 'S')),
  button('Repetir', 'repeat', hotkey('Ctrl', 'R')),
  button('Abrir playlist', 'playlist', { type: 'open_url', url: 'https://open.spotify.com' }),
  button('Tela cheia', 'monitor', hotkey('F11')),
  ...VOLUME_ROW,
];

function createPage(id: string, name: string, position: number, specs: ButtonSpec[]): Page {
  const buttons = specs.map((spec, index) => ({
    ...spec,
    id: `${id}-${index + 1}`,
    pageId: id,
    row: Math.floor(index / COLS),
    col: index % COLS,
  }));
  return { id, name, rows: ROWS, cols: COLS, position, buttons };
}

/** Deck do primeiro uso: o servidor grava no banco uma única vez. Também serve ao mock do celular. */
export const DEFAULT_LAYOUT: Layout = {
  revision: 1,
  pages: [createPage('main', 'Principal', 0, MAIN), createPage('media', 'Mídia', 1, MEDIA)],
};

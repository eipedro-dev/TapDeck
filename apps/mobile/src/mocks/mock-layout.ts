import {
  DEFAULT_BUTTON_COLOR,
  type Action,
  type Button,
  type IconKey,
  type IconRef,
  type KeyName,
  type Layout,
  type Page,
} from '@tapdeck/shared';

const COLS = 4;
const ROWS = 3;

export const PLAYLIST_COVER_ID = 'playlist-cover';

interface ButtonSpec {
  label: string;
  icon: IconKey | { assetId: string };
  action: Action;
  gradient?: boolean;
}

const app = (exe: string): Action => ({ type: 'open_app', target: { kind: 'path', value: exe } });
const hotkey = (...keys: KeyName[]): Action => ({ type: 'hotkey', keys });

const VOLUME_ROW: ButtonSpec[] = [
  {
    label: 'Volume −',
    icon: 'volume-down',
    action: { type: 'media', command: 'volume_down' },
    gradient: true,
  },
  {
    label: 'Volume +',
    icon: 'volume-up',
    action: { type: 'media', command: 'volume_up' },
    gradient: true,
  },
  {
    label: 'Silenciar som',
    icon: 'volume-mute',
    action: { type: 'media', command: 'mute' },
    gradient: true,
  },
  {
    label: 'Silenciar mic.',
    icon: 'mic-mute',
    action: hotkey('Win', 'Alt', 'K'),
    gradient: true,
  },
];

const MAIN: ButtonSpec[] = [
  { label: 'Chrome', icon: 'chrome', action: app('chrome.exe'), gradient: true },
  { label: 'Discord', icon: 'discord', action: app('discord.exe'), gradient: true },
  { label: 'Spotify', icon: 'spotify', action: app('spotify.exe'), gradient: true },
  // O Reicon não tem o logotipo da Steam.
  { label: 'Steam', icon: 'gamepad', action: app('steam.exe'), gradient: true },
  { label: 'VS Code', icon: 'code', action: app('code.exe'), gradient: true },
  { label: 'Figma', icon: 'figma', action: app('figma.exe'), gradient: true },
  { label: 'Docker', icon: 'docker', action: app('docker desktop.exe'), gradient: true },
  { label: 'Terminal', icon: 'terminal', action: app('wt.exe'), gradient: true },
  ...VOLUME_ROW,
];

const MEDIA: ButtonSpec[] = [
  {
    label: 'Reproduzir / pausar',
    icon: 'play-pause',
    action: { type: 'media', command: 'play_pause' },
  },
  { label: 'Anterior', icon: 'skip-previous', action: { type: 'media', command: 'previous' } },
  { label: 'Próxima', icon: 'skip-next', action: { type: 'media', command: 'next' } },
  { label: 'Parar', icon: 'stop', action: { type: 'media', command: 'stop' } },
  { label: 'Aleatório', icon: 'shuffle', action: hotkey('Ctrl', 'S') },
  { label: 'Repetir', icon: 'repeat', action: hotkey('Ctrl', 'R') },
  {
    label: 'Abrir playlist',
    icon: { assetId: PLAYLIST_COVER_ID },
    action: { type: 'open_url', url: 'https://open.spotify.com' },
  },
  { label: 'Tela cheia', icon: 'monitor', action: hotkey('F11') },
  ...VOLUME_ROW,
];

function toIconRef(icon: ButtonSpec['icon']): IconRef {
  return typeof icon === 'string'
    ? { kind: 'builtin', key: icon }
    : { kind: 'image', assetId: icon.assetId };
}

function createPage(id: string, name: string, position: number, specs: ButtonSpec[]): Page {
  const buttons = specs.map(({ label, icon, action, gradient }, index): Button => ({
    id: `${id}-${index + 1}`,
    pageId: id,
    row: Math.floor(index / COLS),
    col: index % COLS,
    label,
    icon: toIconRef(icon),
    color: DEFAULT_BUTTON_COLOR,
    gradient,
    action,
  }));
  return { id, name, rows: ROWS, cols: COLS, position, buttons };
}

export const MOCK_LAYOUT: Layout = {
  revision: 1,
  pages: [createPage('main', 'Principal', 0, MAIN), createPage('media', 'Mídia', 1, MEDIA)],
};

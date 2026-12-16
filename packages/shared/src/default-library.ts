import type { Action, AppTarget, KeyName, MediaCommand } from './actions';
import type { BrandIconKey, GlyphIconKey } from './icon-registry';
import { DEFAULT_BUTTON_COLOR, LOGO_BUTTON_COLOR } from './layout';
import type { LibraryCategory, LibraryItem } from './library';

const media = (command: MediaCommand): Action => ({ type: 'media', command });
const hotkey = (...keys: KeyName[]): Action => ({ type: 'hotkey', keys });
const site = (url: string): Action => ({ type: 'open_url', url });
const app = (value: string, kind: AppTarget['kind'] = 'path'): Action => ({
  type: 'open_app',
  target: { kind, value } as AppTarget,
});

type ItemWithoutCategory = Omit<LibraryItem, 'category'>;

/** Botão com logotipo: fundo escuro, sem gradiente. */
const logo = (
  key: BrandIconKey,
  name: string,
  description: string,
  action: Action,
): ItemWithoutCategory => ({
  key,
  name,
  description,
  icon: { kind: 'builtin', key },
  color: LOGO_BUTTON_COLOR,
  action,
  template: null,
  custom: false,
  favorite: false,
});

/** Botão com ícone genérico: gradiente de marca. */
const glyph = (
  key: string,
  name: string,
  description: string,
  icon: GlyphIconKey,
  action: Action,
): ItemWithoutCategory => ({
  key,
  name,
  description,
  icon: { kind: 'builtin', key: icon },
  color: DEFAULT_BUTTON_COLOR,
  gradient: true,
  action,
  template: null,
  custom: false,
  favorite: false,
});

/** Modelo: a web pede o app ou o endereço antes de criar o botão. */
const template = (
  key: string,
  name: string,
  description: string,
  icon: GlyphIconKey,
  kind: 'app' | 'url',
): ItemWithoutCategory => ({
  ...glyph(key, name, description, icon, media('mute')),
  action: null,
  template: kind,
});

const inCategory = (category: LibraryCategory, items: ItemWithoutCategory[]): LibraryItem[] =>
  items.map((item) => ({ ...item, category }));

// Em `app('spotify.exe')` vai só o nome: o servidor acha onde o aplicativo está instalado.
// `.lnk` é o atalho do Menu Iniciar, para os que não abrem direto pelo executável.
const APPS = inCategory('apps', [
  logo('googlechrome', 'Google Chrome', 'Abre o navegador Google Chrome', app('chrome.exe')),
  logo('spotify', 'Spotify', 'Abre suas músicas e playlists', app('spotify.exe')),
  logo('notion', 'Notion', 'Abre notas e espaços de trabalho', app('notion.exe')),
  logo('slack', 'Slack', 'Abre seus canais de trabalho', app('slack.exe')),
  logo('discord', 'Discord', 'Abre suas conversas e chamadas', app('discord.exe')),
  logo('figma', 'Figma', 'Abre seus arquivos de design', app('figma.exe')),
  logo('microsoftword', 'Microsoft Word', 'Cria ou continua um documento', app('winword.exe')),
  logo('microsoftexcel', 'Microsoft Excel', 'Abre planilhas e tabelas', app('excel.exe')),
  logo('microsoftpowerpoint', 'PowerPoint', 'Abre uma apresentação', app('powerpnt.exe')),
  logo(
    'whatsapp',
    'WhatsApp',
    'Abre suas mensagens',
    app('5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App', 'uwp'),
  ),
  logo('visualstudiocode', 'Visual Studio Code', 'Abre o editor de código', app('code.exe')),
  logo('github', 'GitHub', 'Abre seus repositórios no navegador', site('https://github.com')),
  logo('docker', 'Docker Desktop', 'Abre seus containers', app('docker desktop.exe')),
  glyph(
    'file_explorer',
    'Explorador',
    'Abre o Explorador de Arquivos',
    'folder',
    hotkey('Win', 'E'),
  ),
  glyph(
    'calculator',
    'Calculadora',
    'Abre a Calculadora do Windows',
    'calculator',
    app('Microsoft.WindowsCalculator_8wekyb3d8bbwe!App', 'uwp'),
  ),
  template('open_app', 'Abrir app', 'Abre um aplicativo à sua escolha', 'app-window', 'app'),
]);

const AUDIO_SYSTEM = inCategory('audio_system', [
  glyph('volume_up', 'Volume +', 'Aumenta o volume do Windows', 'volume-up', media('volume_up')),
  glyph(
    'volume_down',
    'Volume −',
    'Diminui o volume do Windows',
    'volume-down',
    media('volume_down'),
  ),
  glyph('mute', 'Silenciar som', 'Liga ou desliga o som', 'volume-mute', media('mute')),
  glyph(
    'play_pause',
    'Reproduzir / pausar',
    'Controla a mídia que está tocando',
    'play-pause',
    media('play_pause'),
  ),
  glyph('next_track', 'Próxima faixa', 'Avança para a próxima', 'skip-next', media('next')),
  glyph(
    'previous_track',
    'Faixa anterior',
    'Volta para a anterior',
    'skip-previous',
    media('previous'),
  ),
  glyph('stop_media', 'Parar', 'Para a reprodução', 'stop', media('stop')),
  glyph(
    'snip',
    'Recortar tela',
    'Escolhe uma parte da tela para copiar',
    'crop',
    hotkey('Win', 'Shift', 'S'),
  ),
  glyph(
    'screenshot',
    'Capturar tela',
    'Salva a tela inteira em Imagens › Capturas de tela',
    'screenshot',
    hotkey('Win', 'PrintScreen'),
  ),
  glyph('lock', 'Bloquear PC', 'Bloqueia a sessão do Windows', 'lock', {
    type: 'system',
    command: 'lock',
  }),
  glyph('sleep', 'Suspender', 'Suspende o PC (ou hiberna, se estiver ativo)', 'moon', {
    type: 'system',
    command: 'sleep',
  }),
  glyph(
    'task_manager',
    'Gerenciador de tarefas',
    'Abre os processos do Windows',
    'task-manager',
    hotkey('Ctrl', 'Shift', 'Esc'),
  ),
  glyph(
    'show_desktop',
    'Área de trabalho',
    'Mostra a área de trabalho',
    'desktop',
    hotkey('Win', 'D'),
  ),
  glyph(
    'switch_window',
    'Alternar janela',
    'Volta para a janela anterior',
    'switch-window',
    hotkey('Alt', 'Tab'),
  ),
  glyph(
    'windows_settings',
    'Configurações',
    'Abre as Configurações do Windows',
    'settings',
    app('ms-settings:', 'protocol'),
  ),
]);

const GAMES = inCategory('games', [
  logo('steam', 'Steam', 'Abre sua biblioteca de jogos', app('steam.exe')),
  logo('epicgames', 'Epic Games', 'Abre a Epic Games Store', app('Epic Games Launcher.lnk')),
  logo('valorant', 'Valorant', 'Abre o Valorant', app('VALORANT.lnk')),
  logo('twitch', 'Twitch', 'Abre a Twitch no navegador', site('https://www.twitch.tv')),
  logo('youtube', 'YouTube', 'Abre o YouTube Studio', site('https://studio.youtube.com')),
  logo('obsstudio', 'OBS Studio', 'Abre o software de transmissão', app('OBS Studio.lnk')),
  glyph('game_bar', 'Game Bar', 'Abre a Xbox Game Bar', 'gamepad', hotkey('Win', 'G')),
  glyph(
    'record_screen',
    'Gravar tela',
    'Inicia ou para a gravação da Xbox Game Bar',
    'record',
    hotkey('Win', 'Alt', 'R'),
  ),
  glyph(
    'stream',
    'Iniciar transmissão',
    'Use o mesmo atalho no OBS: Ctrl+Shift+S',
    'broadcast',
    hotkey('Ctrl', 'Shift', 'S'),
  ),
  glyph(
    'main_scene',
    'Cena principal',
    'Use o mesmo atalho no OBS: Ctrl+1',
    'scene',
    hotkey('Ctrl', '1'),
  ),
  glyph(
    'stream_mic',
    'Microfone da live',
    'Use o mesmo atalho no OBS: Ctrl+Shift+M',
    'mic',
    hotkey('Ctrl', 'Shift', 'M'),
  ),
  glyph(
    'save_clip',
    'Salvar clipe',
    'Guarda os últimos momentos do jogo (app da NVIDIA)',
    'scissors',
    hotkey('Alt', 'F10'),
  ),
]);

const TOOLS = inCategory('tools', [
  template('open_url', 'Abrir site', 'Abre um endereço no navegador', 'globe', 'url'),
  glyph('new_tab', 'Nova guia', 'Abre uma guia no navegador', 'new-tab', hotkey('Ctrl', 'T')),
  glyph(
    'reopen_tab',
    'Reabrir guia',
    'Restaura a última guia fechada',
    'reopen-tab',
    hotkey('Ctrl', 'Shift', 'T'),
  ),
  glyph('copy', 'Copiar', 'Copia o item selecionado', 'copy', hotkey('Ctrl', 'C')),
  glyph('paste', 'Colar', 'Cola a área de transferência', 'paste', hotkey('Ctrl', 'V')),
  glyph('undo', 'Desfazer', 'Desfaz a última ação', 'undo', hotkey('Ctrl', 'Z')),
  glyph('redo', 'Refazer', 'Refaz a última ação desfeita', 'redo', hotkey('Ctrl', 'Y')),
  glyph('emoji', 'Emojis', 'Abre o seletor de emojis', 'emoji', hotkey('Win', 'Period')),
  glyph(
    'timer',
    'Cronômetro',
    'Abre o Relógio do Windows',
    'timer',
    app('Microsoft.WindowsAlarms_8wekyb3d8bbwe!App', 'uwp'),
  ),
]);

/**
 * Biblioteca padrão (PRD §7), usada pela web e pelo celular. O servidor copia estes itens para o
 * banco a cada início; os personalizados e os favoritos do usuário ficam só lá.
 */
export const LIBRARY: readonly LibraryItem[] = [...APPS, ...AUDIO_SYSTEM, ...GAMES, ...TOOLS];

/** Veio da biblioteca padrão? (`libraryKey` de um botão ou `key` de um item.) */
export function isDefaultLibraryKey(key: string | undefined): boolean {
  return LIBRARY.some((item) => item.key === key);
}

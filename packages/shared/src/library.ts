import { ActionSchema, type Action } from './actions';
import type { IconKey } from './icon-registry';
import { DEFAULT_BUTTON_COLOR } from './layout';

export type LibraryCategory = 'media' | 'capture' | 'system' | 'edit' | 'apps';

export interface LibraryItem {
  key: string;
  name: string;
  category: LibraryCategory;
  description: string;
  icon: IconKey;
  color: string;
  /** `null` nos modelos que pedem um dado ao adicionar (app ou URL). */
  action: Action | null;
  template: 'app' | 'url' | null;
}

const BRAND = '#E85002';
const GRAY = DEFAULT_BUTTON_COLOR;

const hotkey = (...keys: Extract<Action, { type: 'hotkey' }>['keys']): Action => ({
  type: 'hotkey',
  keys,
});
const media = (command: Extract<Action, { type: 'media' }>['command']): Action => ({
  type: 'media',
  command,
});

/** Os 24 botões iniciais (PRD §7). Somente leitura. */
export const LIBRARY: readonly LibraryItem[] = [
  // Mídia (7)
  {
    key: 'volume_up',
    name: 'Volume +',
    category: 'media',
    description: 'Aumenta o volume',
    icon: 'volume-up',
    color: GRAY,
    action: media('volume_up'),
    template: null,
  },
  {
    key: 'volume_down',
    name: 'Volume −',
    category: 'media',
    description: 'Diminui o volume',
    icon: 'volume-down',
    color: GRAY,
    action: media('volume_down'),
    template: null,
  },
  {
    key: 'mute',
    name: 'Mudo',
    category: 'media',
    description: 'Liga/desliga o som',
    icon: 'volume-mute',
    color: GRAY,
    action: media('mute'),
    template: null,
  },
  {
    key: 'play_pause',
    name: 'Play/Pause',
    category: 'media',
    description: 'Alterna reprodução',
    icon: 'play-pause',
    color: GRAY,
    action: media('play_pause'),
    template: null,
  },
  {
    key: 'next_track',
    name: 'Próxima',
    category: 'media',
    description: 'Próxima faixa',
    icon: 'skip-next',
    color: GRAY,
    action: media('next'),
    template: null,
  },
  {
    key: 'previous_track',
    name: 'Anterior',
    category: 'media',
    description: 'Faixa anterior',
    icon: 'skip-previous',
    color: GRAY,
    action: media('previous'),
    template: null,
  },
  {
    key: 'stop_media',
    name: 'Parar',
    category: 'media',
    description: 'Para a reprodução',
    icon: 'stop',
    color: GRAY,
    action: media('stop'),
    template: null,
  },
  // Captura (4)
  {
    key: 'screenshot',
    name: 'Captura',
    category: 'capture',
    description: 'Captura a tela inteira (Win+PrintScreen)',
    icon: 'screenshot',
    color: GRAY,
    action: hotkey('Win', 'PrintScreen'),
    template: null,
  },
  {
    key: 'snip',
    name: 'Recortar',
    category: 'capture',
    description: 'Recorte de tela (Win+Shift+S)',
    icon: 'crop',
    color: GRAY,
    action: hotkey('Win', 'Shift', 'S'),
    template: null,
  },
  {
    key: 'record_screen',
    name: 'Gravar tela',
    category: 'capture',
    description: 'Inicia/para a gravação (Win+Alt+R, Xbox Game Bar)',
    icon: 'record',
    color: BRAND,
    action: hotkey('Win', 'Alt', 'R'),
    template: null,
  },
  {
    key: 'game_bar',
    name: 'Game Bar',
    category: 'capture',
    description: 'Abre a Xbox Game Bar (Win+G)',
    icon: 'gamepad',
    color: GRAY,
    action: hotkey('Win', 'G'),
    template: null,
  },
  // Sistema (6)
  {
    key: 'lock',
    name: 'Bloquear',
    category: 'system',
    description: 'Bloqueia o PC',
    icon: 'lock',
    color: GRAY,
    action: { type: 'system', command: 'lock' },
    template: null,
  },
  {
    key: 'sleep',
    name: 'Suspender',
    category: 'system',
    description: 'Suspende o PC (com hibernação ativa, hiberna)',
    icon: 'moon',
    color: GRAY,
    action: { type: 'system', command: 'sleep' },
    template: null,
  },
  {
    key: 'show_desktop',
    name: 'Área de trabalho',
    category: 'system',
    description: 'Mostra a área de trabalho (Win+D)',
    icon: 'desktop',
    color: GRAY,
    action: hotkey('Win', 'D'),
    template: null,
  },
  {
    key: 'switch_window',
    name: 'Alternar janela',
    category: 'system',
    description: 'Alterna entre janelas (Alt+Tab)',
    icon: 'switch-window',
    color: GRAY,
    action: hotkey('Alt', 'Tab'),
    template: null,
  },
  {
    key: 'task_manager',
    name: 'Gerenciador',
    category: 'system',
    description: 'Gerenciador de tarefas (Ctrl+Shift+Esc)',
    icon: 'task-manager',
    color: GRAY,
    action: hotkey('Ctrl', 'Shift', 'Esc'),
    template: null,
  },
  {
    key: 'windows_settings',
    name: 'Configurações',
    category: 'system',
    description: 'Abre as Configurações do Windows',
    icon: 'settings',
    color: GRAY,
    action: { type: 'open_app', target: { kind: 'protocol', value: 'ms-settings:' } },
    template: null,
  },
  // Edição (3)
  {
    key: 'copy',
    name: 'Copiar',
    category: 'edit',
    description: 'Ctrl+C',
    icon: 'copy',
    color: GRAY,
    action: hotkey('Ctrl', 'C'),
    template: null,
  },
  {
    key: 'paste',
    name: 'Colar',
    category: 'edit',
    description: 'Ctrl+V',
    icon: 'paste',
    color: GRAY,
    action: hotkey('Ctrl', 'V'),
    template: null,
  },
  {
    key: 'undo',
    name: 'Desfazer',
    category: 'edit',
    description: 'Ctrl+Z',
    icon: 'undo',
    color: GRAY,
    action: hotkey('Ctrl', 'Z'),
    template: null,
  },
  // Apps (4)
  {
    key: 'file_explorer',
    name: 'Explorador',
    category: 'apps',
    description: 'Explorador de Arquivos (Win+E)',
    icon: 'folder',
    color: GRAY,
    action: hotkey('Win', 'E'),
    template: null,
  },
  {
    key: 'calculator',
    name: 'Calculadora',
    category: 'apps',
    description: 'Abre a Calculadora',
    icon: 'calculator',
    color: GRAY,
    action: {
      type: 'open_app',
      target: { kind: 'uwp', value: 'Microsoft.WindowsCalculator_8wekyb3d8bbwe!App' },
    },
    template: null,
  },
  {
    key: 'open_app',
    name: 'Abrir app',
    category: 'apps',
    description: 'Abre um aplicativo à sua escolha',
    icon: 'app-window',
    color: GRAY,
    action: null,
    template: 'app',
  },
  {
    key: 'open_url',
    name: 'Abrir site',
    category: 'apps',
    description: 'Abre um site no navegador',
    icon: 'globe',
    color: GRAY,
    action: null,
    template: 'url',
  },
];

/** Garante, em tempo de execução, que toda ação do catálogo é válida. */
export function assertLibraryIsValid(items: readonly LibraryItem[] = LIBRARY): void {
  for (const item of items) {
    if (item.action) ActionSchema.parse(item.action);
  }
}

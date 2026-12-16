import type {
  ActionType,
  ErrorCode,
  GlyphIconKey,
  KeyName,
  MediaCommand,
  SystemCommand,
} from "@tapdeck/shared";

// Textos que não são de uma tela só: nomes do contrato, erros e avisos.

export const ACTION_TYPE_LABELS: Record<ActionType, string> = {
  open_app: "Abrir aplicativo",
  hotkey: "Atalho de teclado",
  media: "Controle de mídia",
  open_url: "Abrir site",
  system: "Comando do sistema",
};

export const MEDIA_LABELS: Record<MediaCommand, string> = {
  volume_up: "Aumentar volume",
  volume_down: "Diminuir volume",
  mute: "Silenciar som",
  play_pause: "Reproduzir / pausar",
  next: "Próxima faixa",
  previous: "Faixa anterior",
  stop: "Parar",
};

export const SYSTEM_LABELS: Record<SystemCommand, string> = {
  lock: "Bloquear o PC",
  sleep: "Suspender o PC",
};

/** Só as teclas cujo nome muda em português. */
export const KEY_LABELS: Partial<Record<KeyName, string>> = {
  Space: "Espaço",
  Up: "↑",
  Down: "↓",
  Left: "←",
  Right: "→",
  Period: ".",
};

export const ICON_LABELS: Record<GlyphIconKey, string> = {
  "volume-up": "Volume alto",
  "volume-down": "Volume baixo",
  "volume-mute": "Sem som",
  "play-pause": "Reproduzir",
  "skip-next": "Próxima",
  "skip-previous": "Anterior",
  stop: "Parar",
  shuffle: "Aleatório",
  repeat: "Repetir",
  playlist: "Playlist",
  screenshot: "Captura de tela",
  crop: "Recortar",
  record: "Gravar",
  broadcast: "Transmissão",
  scene: "Cena",
  scissors: "Tesoura",
  gamepad: "Controle de jogo",
  lock: "Cadeado",
  moon: "Lua",
  desktop: "Área de trabalho",
  "switch-window": "Janelas",
  "task-manager": "Atividade",
  settings: "Ajustes",
  power: "Energia",
  refresh: "Atualizar",
  copy: "Copiar",
  paste: "Colar",
  undo: "Desfazer",
  redo: "Refazer",
  emoji: "Emoji",
  keyboard: "Teclado",
  folder: "Pasta",
  calculator: "Calculadora",
  "app-window": "Janela",
  globe: "Globo",
  link: "Link",
  "new-tab": "Nova guia",
  "reopen-tab": "Reabrir",
  terminal: "Terminal",
  code: "Código",
  home: "Casa",
  search: "Busca",
  star: "Estrela",
  heart: "Coração",
  music: "Música",
  video: "Vídeo",
  camera: "Câmera",
  mic: "Microfone",
  "mic-mute": "Microfone mudo",
  headphones: "Fones",
  monitor: "Monitor",
  mail: "E-mail",
  chat: "Conversa",
  download: "Download",
  timer: "Cronômetro",
  rocket: "Foguete",
};

export const ERROR_MESSAGES: Record<ErrorCode | "UNREACHABLE", string> = {
  UNREACHABLE: "O Tapdeck não respondeu. Confira a sua internet.",
  VALIDATION_ERROR: "Algum dado não foi aceito. Confira os campos.",
  UNAUTHORIZED: "Sua sessão terminou. Entre de novo.",
  FORBIDDEN: "Isso não pode ser feito daqui.",
  NOT_FOUND: "Isso não existe mais. A tela foi atualizada.",
  CONFLICT: "Não coube ou outra mudança chegou antes. A tela foi atualizada.",
  PAIRING_INVALID: "Código inválido. Gere outro.",
  PAIRING_EXPIRED: "O código venceu. Gere outro.",
  SIGNUP_REFUSED: "O cadastro não foi aceito.",
  RESET_LINK_INVALID: "Este link já foi usado ou venceu.",
  ACTION_FAILED: "O Windows não conseguiu executar a ação.",
  PROTOCOL_MISMATCH: "O aplicativo do celular está em outra versão. Atualize-o.",
  RATE_LIMITED: "Muitas tentativas seguidas. Aguarde um pouco.",
  INTERNAL_ERROR: "Algo deu errado no Tapdeck. Tente de novo.",
};

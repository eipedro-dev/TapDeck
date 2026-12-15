import type { ConnectionStatus } from '@tapdeck/shared';

const status: Record<ConnectionStatus, string> = {
  idle: 'Sem conexão com o PC',
  connecting: 'Conectando…',
  connected: 'Conectado',
  reconnecting: 'Reconectando…',
  offline: 'Sem conexão com o PC',
};

export const strings = {
  appName: 'Tapdeck',
  status,
  common: {
    backToPanel: 'Voltar ao painel',
    cancel: 'Cancelar',
    retry: 'Tentar de novo',
  },
  panel: {
    title: 'Painel',
    loading: 'Carregando o painel…',
    loadError: 'Não foi possível carregar o painel.',
    noPages: 'Nenhuma página ainda. Crie uma na central web.',
    emptyPage: 'Nenhum botão aqui ainda. Adicione pela central web.',
    ready: 'Pronto para enviar comandos',
    offline: 'Botões desativados',
    pressError: 'Não foi possível executar. Tente de novo.',
    settings: 'Configurações',
    page: (current: number, total: number) => `Página ${current} de ${total}`,
    openConnection: 'Abrir a tela de conexão',
  },
  pairing: {
    title: 'Conexão',
    stateTitle: 'Conexão com o Windows',
    noComputer: 'Nenhum computador pareado',
    instructions: 'Aponte a câmera para o QR Code exibido na central web.',
    scan: 'Escanear QR Code',
    codeTitle: 'Código de pareamento',
    codeHelp: 'Sem câmera? Digite os 6 números exibidos na central web.',
    submit: 'Conectar',
    reconnect: 'Reconectar',
    simulateDrop: 'Simular queda (dev)',
    demo: 'Conexão de demonstração',
    errors: {
      format: 'Digite os 6 números do código.',
      PAIRING_INVALID: 'Código inválido. Confira e tente de novo.',
      PAIRING_EXPIRED: 'Este código expirou. Gere um novo na central web.',
      unknown: 'Não foi possível conectar. Tente de novo.',
    },
  },
  settings: {
    title: 'Configurações',
    connection: 'Conexão com o Windows',
    preferences: 'Preferências',
    vibration: 'Vibração',
    vibrationHelp: 'Vibrar ao tocar em um botão',
    showStatus: 'Indicador de status',
    showStatusHelp: 'Sem conexão, ele aparece mesmo desligado',
    forget: 'Esquecer computador',
    forgetTitle: 'Esquecer este computador?',
    forgetMessage: 'Será preciso parear de novo para usar o painel.',
    version: (version: string) => `v${version} · demonstração`,
  },
} as const;

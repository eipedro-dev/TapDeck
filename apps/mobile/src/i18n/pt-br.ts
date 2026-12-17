import type { CloudError } from '../core/cloud-client';
import type { ConnectionIssue, ConnectionStatus } from '../core/deck-service';

const status: Record<ConnectionStatus, string> = {
  idle: 'Sem conexão com o PC',
  connecting: 'Conectando…',
  connected: 'Conectado',
  reconnecting: 'Reconectando…',
  offline: 'Sem conexão com o PC',
};

const issues: Record<ConnectionIssue, string> = {
  UNREACHABLE:
    'Não encontramos o PC. Confira se o Tapdeck está aberto nele e se os dois estão no mesmo Wi-Fi.',
  UNAUTHORIZED: 'O PC ainda não reconhece este celular. Confira se o PC está com internet.',
  PROTOCOL_MISMATCH: 'O app e o programa do PC são de versões diferentes. Atualize os dois.',
};

const cloudErrors: Partial<Record<CloudError['code'], string>> = {
  UNREACHABLE: 'O Tapdeck não respondeu. Confira a sua internet e tente de novo.',
  UNAUTHORIZED: 'E-mail ou senha incorretos.',
  PAIRING_INVALID: 'Este código não vale mais. Gere outro na central web.',
  CONFLICT: 'Esta conta já tem celulares demais. Remova um na central web.',
  RATE_LIMITED: 'Muitas tentativas. Espere um pouco e tente de novo.',
};

export const strings = {
  appName: 'Tapdeck',
  status,
  common: {
    backToPanel: 'Voltar ao painel',
    back: 'Voltar',
    cancel: 'Cancelar',
    retry: 'Tentar de novo',
    demo: 'Demonstração',
  },
  logout: {
    action: 'Sair da conta',
    title: 'Sair da conta?',
    message: 'Para usar o painel de novo, será preciso entrar com o QR Code ou a senha.',
    confirm: 'Sair',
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
  login: {
    title: 'Entrar',
    qrTitle: 'Com o QR Code',
    qrSteps: [
      'No computador, entre na central web.',
      'Em “Dispositivos”, clique em “Conectar celular”.',
      'Escaneie o código que aparece.',
    ],
    scan: 'Escanear QR Code',
    formTitle: 'Com e-mail e senha',
    email: 'E-mail',
    password: 'Senha',
    submit: 'Entrar',
    submitting: 'Entrando…',
    wait: 'A primeira entrada do dia pode levar um minuto.',
    noAccount: 'Ainda não tem conta? Peça um convite a quem já usa.',
    invalid: 'Confira o e-mail e a senha.',
    error: 'Não foi possível entrar. Tente de novo.',
  },
  scan: {
    title: 'Escanear QR Code',
    instructions: 'Aponte a câmera para o QR Code de “Dispositivos”, na central web.',
    entering: 'Entrando na sua conta…',
    again: 'Escanear de novo',
    permission: 'O Tapdeck usa a câmera só para ler o QR Code da central web.',
    allow: 'Permitir câmera',
    openSettings: 'Abrir ajustes',
  },
  connection: {
    title: 'Conexão',
    stateTitle: 'Conexão com o Windows',
    noPc: 'Nenhum PC escolhido',
    reconnect: 'Reconectar',
    simulateDrop: 'Simular queda (dev)',
    issues,
    listTitle: 'Seus PCs',
    loading: 'Buscando os seus PCs…',
    listError: 'Não foi possível buscar os seus PCs. Tente de novo.',
    empty: 'Nenhum PC nesta conta ainda.',
    refresh: 'Atualizar',
    pcOnline: 'Ligado',
    pcOffline: 'Desligado ou sem internet',
    neverOpened: 'Abra o Tapdeck neste PC primeiro',
    inUse: 'Em uso',
    howTo: {
      title: 'Como ligar um PC',
      steps: [
        'No PC, abra o programa do Tapdeck.',
        'Aprove o código na central web, com esta mesma conta.',
        'Deixe o celular no mesmo Wi-Fi do PC.',
      ],
    },
  },
  cloudErrors,
  settings: {
    title: 'Configurações',
    connection: 'Conexão com o Windows',
    preferences: 'Preferências',
    vibration: 'Vibração',
    vibrationHelp: 'Vibrar ao tocar em um botão',
    showStatus: 'Indicador de status',
    showStatusHelp: 'Sem conexão, ele aparece mesmo desligado',
    changePc: 'Trocar de PC',
    account: (name: string, email: string) => `${name} · ${email}`,
    version: (version: string, demo: boolean) => `v${version}${demo ? ' · demonstração' : ''}`,
  },
} as const;

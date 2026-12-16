/** Textos das telas do Deck e dos dispositivos. Os da conta ficam em `pt-br-account.ts`. */
export const strings = {
  common: {
    cancel: "Cancelar",
    retry: "Tentar de novo",
    loading: "Carregando o Tapdeck…",
  },

  action: {
    type: "Tipo de ação",
    incomplete: "Preencha o campo para salvar. Até lá, o botão continua como estava.",
    app: "Aplicativo",
    appHelp:
      "O nome do programa (chrome.exe), o caminho completo dele ou de um atalho (.lnk), ou o ID de um app da loja.",
    appError: "Não reconheci. Use um .exe, um .lnk ou o ID de um app da loja.",
    url: "Endereço do site",
    urlHelp: "Abre no navegador padrão do PC.",
    urlError: "Comece com http:// ou https://.",
    media: "Comando de mídia",
    system: "Comando do sistema",
    hotkey: "Atalho",
    hotkeyMain: "Tecla",
    hotkeyNoMain: "Nenhuma",
    hotkeyRecord: "Gravar",
    hotkeyRecording: "Pressione o atalho…",
    hotkeyHelp: "Grave pressionando as teclas ou monte o atalho aqui.",
    tryIt: "Para testar, toque no botão no celular.",
  },

  button: {
    label: "Nome do botão",
    labelError: "O botão precisa de um nome.",
    icon: "Ícone",
    brands: "Logotipos",
    glyphs: "Ícones",
    selectBrand: (name: string) => `Selecionar logotipo ${name}`,
    selectGlyph: (name: string) => `Selecionar ícone ${name}`,
  },

  template: {
    app: {
      title: "Qual aplicativo abrir?",
      description: "Diga qual programa o botão abre. Você pode mudar depois.",
    },
    url: {
      title: "Qual site abrir?",
      description: "Diga qual endereço o botão abre. Você pode mudar depois.",
    },
    submit: "Adicionar ao Deck",
  },

  deviceLogin: {
    open: "Conectar celular",
    title: "Conectar um celular",
    description: "No celular, abra o Tapdeck, toque em “Escanear QR Code” e aponte para cá.",
    creating: "Gerando o código…",
    expiresIn: (time: string) => `Vale por mais ${time}`,
    expired: "Este código venceu.",
    renew: "Gerar outro",
    warning: "Este código entra na sua conta. Não mostre para outras pessoas.",
    connected: (name: string) => `${name} conectado`,
  },

  connections: {
    now: "Agora",
    neverSeen: "Ainda não se conectou",
    lastSeen: "ÚLTIMA CONEXÃO",
    rename: "Renomear",
    save: "Salvar",
  },

  devices: {
    empty: "Nenhum celular conectado ainda",
    emptyHelp: "Instale o aplicativo no celular e escaneie o QR Code que aparece aqui.",
    none: "Nenhum celular",
    phone: "Seu celular",
    since: "CONECTADO EM",
    renameTitle: "Renomear celular",
    renameHelp: "O nome aparece aqui na central e no PC.",
    name: "Nome do celular",
    renamed: "Celular renomeado",
    remove: "Remover",
    removeTitle: (name: string) => `Remover “${name}”?`,
    removeHelp:
      "Ele sai da sua conta e para de controlar os seus PCs. Para usar de novo, será preciso entrar outra vez.",
    removed: (name: string) => `${name} foi removido`,
  },

  pcs: {
    empty: "Nenhum PC vinculado ainda",
    emptyHelp: "Baixe o Tapdeck no PC e abra. Ele mostra um código para você conferir aqui.",
    none: "Nenhum PC",
    pc: "Seu PC",
    link: "Vincular PC",
    since: "VINCULADO EM",
    address: "ENDEREÇO NA REDE",
    version: "VERSÃO",
    noAddress: "Sem rede local",
    renameTitle: "Renomear PC",
    renameHelp: "O nome aparece aqui na central e no celular.",
    name: "Nome do PC",
    renamed: "PC renomeado",
    remove: "Desvincular",
    removeTitle: (name: string) => `Desvincular “${name}”?`,
    removeHelp:
      "Ele apaga a cópia do seu Deck, e nenhum celular consegue mais controlar este PC. Para voltar, será preciso vincular de novo.",
    removed: (name: string) => `${name} foi desvinculado`,
  },

  save: {
    saved: "Salvo",
    saving: "Salvando…",
    offline: "Sem conexão com a nuvem",
  },

  cloud: {
    connected: "Sincronizado",
    connecting: "Reconectando…",
    offline: "Sem conexão",
  },

  backup: {
    exportTitle: "Exportar uma cópia do seu Deck",
    exportHelp: "Baixe páginas, botões personalizados e favoritos em um único arquivo.",
    export: "Exportar backup",
    exported: "Backup exportado",
    exportedHelp: "Suas páginas, botões personalizados e favoritos estão no arquivo JSON.",
    importTitle: "Importar um backup",
    importHelp: "Traga o Deck de um arquivo exportado pelo Tapdeck, desta conta ou de outra.",
    import: "Importar backup",
    confirmTitle: "Trocar o seu Deck pelo do arquivo?",
    confirmHelp:
      "As páginas, os botões personalizados e os favoritos de agora são apagados. Se quiser guardá-los, exporte antes.",
    choose: "Escolher o arquivo",
    imported: "Backup importado",
    importedHelp: (pages: number) => (pages === 1 ? "1 página." : `${pages} páginas.`),
    invalid: "Este arquivo não é um backup do Tapdeck",
  },

  activity: {
    empty: "Nenhum toque ainda. Toque em um botão no celular e ele aparece aqui.",
    unknownDevice: "Celular removido",
    failed: "não funcionou",
  },
};

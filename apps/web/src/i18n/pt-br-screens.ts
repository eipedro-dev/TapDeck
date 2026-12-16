/** Textos das telas ligadas ao servidor: entrada, editor de ações e dispositivos. */
export const strings = {
  common: {
    cancel: "Cancelar",
    retry: "Tentar de novo",
    loading: "Carregando o Tapdeck…",
  },

  auth: {
    unreachableTitle: "O servidor do Tapdeck não respondeu",
    unreachableHelp:
      "No PC, rode “pnpm start:server” e deixe a janela aberta. Esta tela tenta de novo sozinha.",
    setupTitle: "Crie o seu PIN",
    setupHelp:
      "Ele protege a central: sem o PIN, ninguém da sua rede consegue mudar o que os botões fazem.",
    setupOnlyOnPc: "O PIN só pode ser criado no próprio PC, abrindo a central por “localhost”.",
    setupSubmit: "Criar PIN e entrar",
    loginTitle: "Entre com o seu PIN",
    loginHelp: "É o PIN que você criou no primeiro acesso.",
    loginSubmit: "Entrar",
    forgot: "Esqueceu o PIN? No PC, rode “pnpm reset:pin” na pasta do projeto.",
    pin: "PIN",
    currentPin: "PIN atual",
    newPin: "Novo PIN",
    confirmPin: "Repita o PIN",
    pinHelp: "De 6 a 12 números.",
    pinInvalid: "Use de 6 a 12 números.",
    pinMismatch: "Os dois PINs precisam ser iguais.",
    wrongPin: "PIN incorreto.",
    locked: (wait: string) => `Muitas tentativas seguidas. Aguarde ${wait} e tente de novo.`,
    seconds: (count: number) => `${count} s`,
    minutes: (count: number) => `${count} min`,
    changeTitle: "PIN da central",
    changeHelp: "Trocar o PIN encerra o acesso nos outros navegadores.",
    changeSubmit: "Trocar PIN",
    changed: "PIN trocado",
    logoutTitle: "Sair da central",
    logoutHelp: "O celular continua funcionando. Para editar o Deck, será preciso o PIN.",
    logout: "Sair",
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
    test: "Testar agora",
    testHelp: "Executa a ação de verdade neste PC.",
    testOk: (label: string) => `“${label}” funcionou`,
    testFailed: (label: string) => `“${label}” não funcionou`,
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

  pairing: {
    open: "Conectar aparelho",
    title: "Conectar um aparelho",
    description: "No celular, abra o Tapdeck, toque em “Escanear QR Code” e aponte para cá.",
    creating: "Gerando o código…",
    expiresIn: (time: string) => `Vale por mais ${time}`,
    expired: "Este código venceu.",
    renew: "Gerar outro",
    address: (address: string) => `O celular vai se conectar a ${address}`,
    paired: (name: string) => `${name} conectado`,
  },

  devices: {
    title: "Seus aparelhos",
    empty: "Nenhum aparelho conectado ainda",
    emptyHelp: "Gere um QR Code aqui e escaneie com o aplicativo Tapdeck no celular.",
    none: "Nenhum aparelho",
    phone: "Seu celular",
    neverSeen: "Ainda não se conectou",
    now: "Agora",
    lastSeen: "ÚLTIMA CONEXÃO",
    pairedAt: "PAREADO EM",
    rename: "Renomear",
    renameTitle: "Renomear aparelho",
    renameHelp: "O nome aparece só aqui na central.",
    name: "Nome do aparelho",
    save: "Salvar",
    renamed: "Aparelho renomeado",
    revoke: "Remover",
    revokeTitle: (name: string) => `Remover “${name}”?`,
    revokeHelp:
      "Ele para de controlar o PC na hora. Para usar de novo, será preciso escanear outro QR Code.",
    revoked: (name: string) => `${name} foi removido`,
  },

  save: {
    saved: "Salvo",
    saving: "Salvando…",
    offline: "Sem conexão com o servidor",
  },

  server: {
    online: "Servidor online",
    connecting: "Reconectando…",
    offline: "Servidor desligado",
    thisPc: "Este PC",
    noNetwork: "Sem rede local",
  },

  activity: {
    empty: "Nenhum toque ainda. Toque em um botão no celular e ele aparece aqui.",
    test: "Teste pela central",
    failed: "não funcionou",
  },
};

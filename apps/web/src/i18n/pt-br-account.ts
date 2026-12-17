import { PASSWORD_MAX, PASSWORD_MIN } from "@tapdeck/shared";

/** Textos da conta: entrada, cadastro, senha, convites, vínculo do PC e download. */
export const accountStrings = {
  name: "Nome",
  email: "E-mail",
  password: "Senha",
  currentPassword: "Senha atual",
  newPassword: "Nova senha",
  confirmPassword: "Repita a senha",
  nameRequired: "Diga como quer ser chamado.",
  emailInvalid: "Confira o e-mail.",
  passwordHelp: `Pelo menos ${PASSWORD_MIN} caracteres. Uma frase curta funciona bem.`,
  passwordRequired: "Digite a sua senha.",
  passwordLength: `Use de ${PASSWORD_MIN} a ${PASSWORD_MAX} caracteres.`,
  passwordMismatch: "As duas senhas precisam ser iguais.",
  locked: (wait: string) => `Muitas tentativas seguidas. Aguarde ${wait} e tente de novo.`,
  seconds: (count: number) => `${count} s`,
  minutes: (count: number) => `${count} min`,
  roles: { admin: "Administrador", member: "Membro" },

  unreachable: {
    title: "O Tapdeck não respondeu",
    help: "Confira a sua internet. Depois de um tempo parado, ele leva até um minuto para voltar. Esta tela tenta de novo sozinha.",
  },

  login: {
    title: "Entre na sua conta",
    help: "Monte o seu Deck, vincule o PC e conecte o celular.",
    submit: "Entrar",
    wrong: "E-mail ou senha incorretos.",
    forgot: "Esqueci a senha",
    download: "Baixar o app",
    noAccount: "Ainda não tem conta? Peça um convite a quem já usa o Tapdeck.",
  },

  signup: {
    title: "Crie a sua conta",
    help: "O convite vale para uma conta só.",
    submit: "Criar conta",
    refused:
      "Não foi possível criar a conta. O convite pode ter vencido ou já ter sido usado, ou este e-mail já tem conta.",
    noInviteTitle: "Falta o convite",
    noInviteHelp:
      "Para criar uma conta, abra o link de convite que você recebeu. Se ele não funcionar, peça outro.",
    back: "Já tenho conta",
  },

  forgot: {
    title: "Esqueceu a senha?",
    help: "Diga o e-mail da conta. Enviamos um link para criar uma senha nova.",
    submit: "Enviar o link",
    sentTitle: "Confira o seu e-mail",
    sentHelp:
      "Se este e-mail tiver uma conta, o link chega em alguns minutos e vale por 1 hora. Olhe também o spam.",
    back: "Voltar para a entrada",
  },

  reset: {
    title: "Crie uma senha nova",
    help: "Ao trocar, todos os navegadores e celulares saem da conta.",
    submit: "Trocar a senha",
    invalid: "Este link já foi usado ou venceu.",
    invalidHelp: "Peça outro: ele chega em alguns minutos.",
    again: "Pedir outro link",
    doneTitle: "Senha trocada",
    doneHelp: "Entre com a senha nova.",
  },

  change: {
    title: "Senha",
    help: "Ao trocar, os outros navegadores e os celulares saem da conta e precisam entrar de novo.",
    submit: "Trocar a senha",
    wrong: "Senha atual incorreta.",
    done: "Senha trocada",
  },

  logout: {
    title: "Sair da conta",
    help: "Sai só deste navegador. O celular e o PC continuam funcionando.",
    submit: "Sair",
  },

  invites: {
    title: "Convites",
    help: "Cada convite cria uma conta, uma vez só, e vale por 7 dias.",
    create: "Criar convite",
    createdTitle: "Convite criado",
    createdHelp: "Envie este link para uma pessoa. Ele não aparece de novo depois de fechar.",
    link: "Link do convite",
    copy: "Copiar",
    copied: "Link copiado",
    empty: "Nenhum convite ainda.",
    createdAt: (date: string) => `Criado em ${date}`,
    open: (date: string) => `Aberto até ${date}`,
    usedBy: (name: string) => `Usado por ${name}`,
    expired: "Vencido",
    cancel: "Cancelar convite",
    cancelTitle: "Cancelar este convite?",
    cancelHelp: "O link para de funcionar. Quem já criou a conta não é afetado.",
    canceled: "Convite cancelado",
  },

  link: {
    title: "Vincular um PC",
    askCode: "Abra o Tapdeck no PC e digite o código que aparece na janela dele.",
    code: "Código do PC",
    codeInvalid: "O código tem 8 letras e números, como ABCD-2345.",
    next: "Continuar",
    notFound: "Este código não existe ou venceu. Confira a janela do PC.",
    confirmTitle: (name: string) => `Vincular “${name}”?`,
    confirmHelp:
      "Confira se este é o código da janela do Tapdeck no seu PC. Se você não abriu o programa agora, não continue.",
    confirm: "É o meu PC, vincular",
    cancel: "Cancelar",
    doneTitle: "PC vinculado",
    doneHelp: (name: string) =>
      `“${name}” agora recebe o seu Deck. Falta conectar o celular, se ainda não conectou.`,
    connectPhone: "Conectar o celular",
  },

  download: {
    title: "Baixar o Tapdeck",
    help: "São duas partes: o programa no PC e o aplicativo no celular. Os dois usam a sua conta.",
    pcTitle: "No PC com Windows",
    pcButton: "Baixar para Windows",
    phoneTitle: "No celular Android",
    phoneButton: "Baixar o APK",
    phoneQr: "Está no PC? Aponte a câmera do celular para abrir esta página nele.",
    back: "Ir para a central",
  },
};

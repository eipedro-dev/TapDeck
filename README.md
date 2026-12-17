<div align="center">

# TapDeck

**Transforme um smartphone Android em um painel de controle personalizável para Windows. Cada pessoa tem a própria conta, o próprio deck e o próprio PC.**

![Node](https://img.shields.io/badge/Node-24-339933?style=flat-square&logo=node.js&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-12.25.1-F69220?style=flat-square&logo=pnpm&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Monorepo-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Plataforma](https://img.shields.io/badge/Plataforma-Windows%20%2B%20Android-0078D4?style=flat-square)
![Status](https://img.shields.io/badge/Status-Em%20desenvolvimento-E85002?style=flat-square)

</div>

---

## Índice

- [Sobre o projeto e seus objetivos](#sobre-o-projeto-e-seus-objetivos)
- [Funcionalidades implementadas](#funcionalidades-implementadas)
- [Funcionalidades planejadas](#funcionalidades-planejadas)
- [Demonstração visual](#demonstração-visual)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Arquitetura e comunicação](#arquitetura-e-comunicação)
- [Estrutura de diretórios](#estrutura-de-diretórios)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Configuração do ambiente](#configuração-do-ambiente)
- [Execução do projeto](#execução-do-projeto)
- [Testes](#testes)
- [Roadmap](#roadmap)
- [Contribuição](#contribuição)
- [Licença](#licença)

---

## Sobre o projeto e seus objetivos

O **TapDeck** reutiliza um smartphone Android sem uso (tendo como referência inicial um Samsung Galaxy A10) como um painel físico de atalhos para computadores Windows, inspirado no conceito de Stream Deck.

São quatro partes:

- **Central Web (`apps/web`)**: online. Conta, páginas, botões, biblioteca, PCs e celulares.
- **Nuvem (`apps/cloud`)**: guarda as contas e os decks e entrega a web. **Não executa nada em nenhum PC.**
- **Programa do PC (`apps/server`)**: roda no Windows de cada pessoa, copia o deck da conta e executa as ações.
- **Aplicativo Mobile (`apps/mobile`)**: o painel. O toque vai direto ao PC, pelo **Wi-Fi local**, e funciona mesmo sem internet.

**Objetivos principais:**

1. Executar ações no Windows (mídia, atalhos de teclado, sistema, abertura de aplicativos e URLs) com baixa latência e feedback imediato.
2. Oferecer configuração visual completa pela interface web, com prévia do dispositivo e atualização em tempo real.
3. Garantir que ninguém veja nem controle o PC de outra pessoa: contas por convite, tokens revogáveis por aparelho e catálogo fechado de ações.
4. Manter identidade visual consistente por meio de design tokens compartilhados e arquitetura modular testada desde a base.

Para detalhes completos de requisitos e regras, consulte [`docs/PRD.md`](docs/PRD.md) e [`docs/RULES.md`](docs/RULES.md).

---

## Funcionalidades implementadas

Você edita o deck na web, o PC copia e o celular atualiza na hora, sem reiniciar nada:

- **Contas**: cadastro por convite, login, recuperação de senha por e-mail, sessões renovadas e encerradas com segurança.
- **Central Web (`apps/web`)**:
  - Construtor visual de grade, editor de botões (nome, ícone ou logotipo, cor e ação), gravação de atalhos, biblioteca com **65 botões prontos**, favoritos e botões personalizados.
  - Vincular PCs, conectar celulares por QR Code, renomear, remover e ver as últimas ações ao vivo.
  - Exportar e importar o deck; página pública para baixar o app.
- **Mobile (`apps/mobile`)**:
  - Painel em paisagem com grade 4×3 paginada por deslize, entrada por QR Code ou senha, escolha do PC, atualização ao vivo, reconexão automática e o último deck quando não há conexão.
- **Programa do PC (`apps/server`)**:
  - Vínculo por código, cópia local do deck, confirmação de cada toque sem repetir pedidos, e execução no Windows: mídia, volume, atalhos, bloquear, suspender, abrir aplicativos e sites.
- **Nuvem (`apps/cloud`)**:
  - API e tempo real com isolamento por conta, testado em todas as rotas; limites de tentativas; migrations versionadas.
- **Distribuição**: uma tag gera o APK assinado e o programa do PC e publica os dois ([`docs/PUBLICAR.md`](docs/PUBLICAR.md)).
- **Governança de código**: contratos Zod compartilhados, design tokens, ESLint, Prettier, Conventional Commits e CI com lint, tipos, testes, build e auditoria.

---

## Funcionalidades planejadas

Especificadas em [`docs/TASKS.md`](docs/TASKS.md), mas **ainda não implementadas**:

- **Web e nuvem**: imagens próprias nos botões, grades de outros tamanhos, arrastar só com o teclado, tela completa de Atividade e excluir a própria conta.
- **Mobile**: estados executando/sucesso/erro dos botões e tela sempre ligada.
- **Programa do PC**: ícone na bandeja, início com o Windows, atualização automática e criptografia no Wi-Fi.
- **Testes de ponta a ponta**: Playwright na web e Maestro no celular.
- **Mais adiante**: macros de múltiplos passos e integração com OBS e players de mídia.

---

## Demonstração visual

> [!NOTE]
> Os screenshots e gravações de tela oficiais serão adicionados aqui na Fase 4.

|                          Central Web (`apps/web`)                          |                     Painel Mobile (`apps/mobile`)                     |
| :------------------------------------------------------------------------: | :-------------------------------------------------------------------: |
| _Espaço reservado para captura de tela do construtor de deck e biblioteca_ | _Espaço reservado para captura de tela da grade de botões no Android_ |

---

## Tecnologias utilizadas

| Camada                 | Pacote / Pasta           | Principais tecnologias                                                                                                                                   |
| :--------------------- | :----------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Monorepo & Tooling** | Raiz / `packages/config` | `pnpm` workspaces (`pnpm@12.25.1`), TypeScript, ESLint, Prettier, Husky, `lint-staged`, `commitlint`                                                     |
| **Central Web**        | `apps/web`               | React 19, Vite 8, Tailwind CSS v4, TanStack Router, TanStack Query, Radix UI, Lucide React, Reicon (`reicon-react`), Zod                                 |
| **App Mobile**         | `apps/mobile`            | Expo (`~58`), React Native (`0.88`), React 19, `expo-router`, React Native Reanimated, `expo-camera`, `socket.io-client`, Reicon (`reicon-react-native`) |
| **Nuvem**              | `apps/cloud`             | Node.js 24, NestJS 12, Socket.IO, Zod, Turso (`@libsql/client`), Drizzle ORM, `jose`, Argon2id                                                           |
| **Programa do PC**     | `apps/server`            | Node.js 24, NestJS 12, Socket.IO, Zod, SQLite (`better-sqlite3`), Drizzle ORM                                                                            |
| **Contratos**          | `packages/shared`        | TypeScript, Zod (`zod@4`), `tsup`, Vitest                                                                                                                |
| **Design Tokens**      | `packages/design-tokens` | TypeScript, CSS Custom Properties, `tsup`, Vitest                                                                                                        |

---

## Arquitetura e comunicação

A nuvem guarda, o PC executa. Os clientes nunca enviam comandos, só o identificador do botão tocado (`buttonId`), e a nuvem não tem como mandar um PC executar nada. Os contratos são validados por schemas compartilhados em [`packages/shared`](packages/shared).

```mermaid
flowchart LR
  W["Navegador<br/>apps/web"] -->|HTTPS| C["Nuvem<br/>apps/cloud"]
  C --- DB[("Turso")]
  M["Celular<br/>apps/mobile"] -->|HTTPS: login| C
  S["Programa do PC<br/>apps/server"] -->|só saída: copia o deck| C
  M ==>|Wi-Fi local: toque| S
  S --> PA["Windows"]
```

Documentação complementar de arquitetura:

- Arquitetura detalhada e modelo de dados: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Diretrizes visuais e tokens: [`docs/DESIGN.md`](docs/DESIGN.md)
- Resultados e estrutura dos spikes técnicos: [`docs/spikes.md`](docs/spikes.md)
- Decisões: [banco de dados](docs/adr/0003-sqlite-drizzle.md), [contas na nuvem](docs/adr/0011-contas-na-nuvem.md), [hospedagem e distribuição](docs/adr/0012-hospedagem-e-distribuicao.md)
- Decisão de execução de teclas no Windows: [`docs/adr/0009-teclas-no-windows.md`](docs/adr/0009-teclas-no-windows.md)

---

## Estrutura de diretórios

```text
TapDeck/
├─ .github/workflows/           # ci.yml (cada PR) e release.yml (cada tag)
├─ apps/
│  ├─ cloud/                    # Nuvem: contas e decks (NestJS). Entrega a web
│  ├─ mobile/                   # Aplicativo Android (Expo / React Native)
│  ├─ server/                   # Programa do PC (NestJS)
│  └─ web/                      # Central de configuração (React + Vite + Tailwind)
├─ docs/
│  ├─ adr/                      # Decisões de arquitetura
│  ├─ ARCHITECTURE.md           # Arquitetura, banco, protocolo e segurança
│  ├─ DESIGN.md                 # Princípios visuais, paleta, tipografia e componentes
│  ├─ PRD.md                    # Requisitos do produto e escopo
│  ├─ PUBLICAR.md               # Como pôr no ar e lançar uma versão
│  ├─ RULES.md                  # Regras de engenharia e contribuição
│  └─ TASKS.md                  # Plano de execução por fases e tarefas
├─ packages/
│  ├─ config/                   # tsconfig.base.json compartilhado
│  ├─ design-tokens/            # Tokens de design em TS e CSS gerado
│  ├─ server-common/            # Segredos, limites e erros, iguais na nuvem e no PC
│  └─ shared/                   # Schemas Zod, biblioteca de 65 botões, protocolo e erros
├─ scripts/                     # Gerar APK, .zip e ícones; conferir a nuvem; firewall
├─ spikes/                      # Protótipos de validação (arquivados)
└─ render.yaml                  # Hospedagem da nuvem
```

---

## Pré-requisitos

- **Windows 10/11** (obrigatório para executar as ações; **não** rode o programa do PC dentro do WSL).
- **Node.js 24.7 ou mais novo** (a nuvem usa o Argon2 do próprio Node; consulte [`.nvmrc`](.nvmrc)).
- **pnpm `12.25.1`** (habilite via `corepack enable`).
- **Git** instalado para versionamento e hooks do Husky.
- **Android Platform Tools (`adb`)** e smartphone Android na mesma rede Wi-Fi (opcionais para desenvolvimento e testes no dispositivo físico via Expo).

---

## Instalação

1. Clone o repositório diretamente no sistema de arquivos do Windows (por exemplo, `C:\dev\TapDeck`):

```powershell
git clone <url-do-repositorio>
cd TapDeck
```

2. Instale as dependências do monorepo:

```powershell
pnpm install
```

3. Compile os pacotes internos (`@tapdeck/shared` e `@tapdeck/design-tokens`), pois os aplicativos consomem os artefatos gerados em `dist/`:

```powershell
pnpm build:packages
```

---

## Configuração do ambiente

Para desenvolver, nada precisa ser configurado. As variáveis opcionais e as de produção estão no `.env.example` de cada aplicação ([nuvem](apps/cloud/.env.example), [PC](apps/server/.env.example), [celular](apps/mobile/.env.example)).

Execute o diagnóstico de ambiente para validar versões de ferramentas, sistema operacional e endereços IPv4 privados da rede local:

```powershell
pnpm doctor
```

---

## Execução do projeto

> **Só quer usar?** Se alguém já publicou o Tapdeck e convidou você, abra o convite e siga a página **Baixar o app**. O que vem abaixo é para rodar a partir do código.

### Tudo no seu PC

O PC e o celular precisam estar na mesma rede. No celular, instale o **Expo Go**. São três terminais:

1. A nuvem, com a web em `http://localhost:3800`. Na primeira vez, o terminal mostra o link para criar a conta:

```powershell
pnpm start:cloud
```

2. O programa do PC. Ele abre a web com um código: confira e aceite.

```powershell
pnpm start:server
```

3. O aplicativo, que você abre no Expo Go:

```powershell
pnpm dev:mobile
```

Na web, vá em **Dispositivos › Conectar celular**. No aplicativo, toque em **Escanear QR Code**. Pronto: o que você mudar em **Meu Deck** aparece no celular na hora.

**Vai usar os botões do OBS ou do Discord?** Eles enviam teclas que não existem no seu teclado (F13 a F24), então é preciso ligar cada uma à função. Coloque o botão no Deck, abra os atalhos do programa (OBS: **Configurações › Teclas de atalho**; Discord: **Configurações › Teclas de atalho**), clique no campo da função e toque no botão no celular. Se o OBS estiver aberto como administrador, as teclas não chegam nele.

**Esqueceu a senha?** Use **Esqueci a senha**. Rodando no seu PC, o e-mail aparece no terminal da nuvem.

**Atualizou o código ou trocou um logotipo?** Pare os três comandos com `Ctrl+C`, rode-os de novo e reabra o aplicativo. Os logotipos ficam em `apps/web/public/assets/icons`, e o `pnpm dev:mobile` gera os do celular a partir deles.

**O celular não encontra o PC?** Confira se a rede está como _Privada_ no Windows e libere a porta, em um PowerShell aberto como administrador:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\windows-firewall.ps1
```

Roteadores com "isolamento de clientes" e redes de convidados também impedem a conexão. Use só em redes de confiança: a conversa no Wi-Fi ainda não é criptografada.

### Na internet, para os amigos

O passo a passo está em [`docs/PUBLICAR.md`](docs/PUBLICAR.md): hospedagem grátis, e-mail, assinatura do APK e como lançar uma versão.

### Desenvolvimento

Cada aplicação do monorepo possui um script dedicado na raiz:

```powershell
# Nuvem (modo watch)
pnpm dev:cloud

# Central Web (Vite). Precisa da nuvem rodando em outro terminal
pnpm dev:web

# Programa do PC (modo watch)
pnpm dev:server

# Aplicativo Mobile (Expo)
pnpm dev:mobile

# Aplicativo Mobile com dados simulados, sem PC nem internet
$env:EXPO_PUBLIC_TAPDECK_MOCK = "1"; pnpm dev:mobile

# Watch dos pacotes compartilhados (shared e design-tokens)
pnpm dev:packages
```

Para compilar todos os pacotes e aplicações:

```powershell
pnpm build
```

---

## Testes

O projeto conta com suítes de testes automatizados distribuídas por pacote/aplicação:

- **`packages/shared`**, **`server-common`** e **`design-tokens`** (Vitest): contratos, os 65 botões da biblioteca, segredos, limites e tokens visuais.
- **`apps/cloud`** (Jest + Supertest): contas, sessões, convites, deck, PCs e celulares, com banco temporário. Um teste percorre todas as rotas com os ids de outra conta e outro, sem login.
- **`apps/server`** (Jest): vínculo, cópia do deck, quedas e execução das ações, com uma nuvem falsa e um Windows simulado.
- **`apps/web`** (Vitest + Testing Library): telas da conta, edição do deck, biblioteca e dispositivos, com uma nuvem falsa em memória.
- **`apps/mobile`** (Jest + `jest-expo`): login, escolha do PC, grade, conexão, modo offline e rotas protegidas.

O `pnpm test` roda uma suíte por vez. Cada uma já usa todos os núcleos: juntas, não terminam antes e fazem os testes mais pesados estourarem o tempo no CI.

Comandos de verificação na raiz do repositório:

```powershell
# Executar todas as suítes de teste
pnpm test

# Verificar tipagem TypeScript em todo o monorepo
pnpm typecheck

# Executar lint em todos os workspaces
pnpm lint

# Verificar formatação com Prettier
pnpm format:check
```

---

## Roadmap

O acompanhamento detalhado das entregas está centralizado em [`docs/TASKS.md`](docs/TASKS.md):

- [x] **Fase 0 — Fundação**: monorepo, contratos, design tokens, CI e spikes.
- [ ] **Fase 1 — Interfaces**: telas da web e do celular _(falta: imagens próprias, tamanho da grade e estados do botão)_.
- [ ] **Fase 2 — Servidor Windows**: execução das ações e tempo real _(falta: envio de imagens)_.
- [ ] **Fase 3 — Integração e E2E**: tudo conversando, com cache offline _(falta: Playwright e Maestro)_.
- [ ] **Fase 4 — Qualidade e vitrine**: revisão de segurança _(feita)_, performance no Galaxy A10, acessibilidade e vídeo.
- [ ] **Fase 5 — Contas e distribuição**: contas, nuvem, programa do PC e APK _(falta: publicar)_.

---

## Contribuição

Antes de abrir um pull request, leia [`docs/RULES.md`](docs/RULES.md) para conhecer as fronteiras arquiteturais e convenções do projeto.

1. Utilize **Conventional Commits** nas mensagens de commit (validado automaticamente via `commitlint` + `husky`).
2. Mantenha contratos compartilhados exclusivamente em `packages/shared` e tokens visuais em `packages/design-tokens`.
3. Garanta que todas as verificações passem antes de enviar alterações:

```powershell
pnpm build:packages
pnpm lint
pnpm typecheck
pnpm test
```

---

## Licença

A definir. O repositório ainda não possui um arquivo `LICENSE` raiz definido (`"private": true` em [`package.json`](package.json)).

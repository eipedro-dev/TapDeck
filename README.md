<div align="center">

# TapDeck

**Transforme um smartphone Android em um painel de controle personalizável para Windows pela rede Wi-Fi local.**

![Node](https://img.shields.io/badge/Node-%3E%3D22-339933?style=flat-square&logo=node.js&logoColor=white)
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

A comunicação acontece inteiramente na **rede Wi-Fi local**, sem dependência de nuvem ou contas externas. O fluxo divide responsabilidades entre três aplicações:

- **Central Web (`apps/web`)**: configuração visual de páginas, grade de botões, biblioteca de ações, personalização de ícones/cores e gerenciamento de dispositivos.
- **Aplicativo Mobile (`apps/mobile`)**: painel tátil dedicado à execução dos comandos e exibição de status de conexão.
- **Servidor Local (`apps/server`)**: servidor Node.js (NestJS) executado nativamente no Windows, responsável pela persistência, autenticação, comunicação em tempo real e execução segura das ações no sistema operacional.

**Objetivos principais:**

1. Executar ações no Windows (mídia, atalhos de teclado, sistema, abertura de aplicativos e URLs) com baixa latência e feedback imediato.
2. Oferecer configuração visual completa pela interface web, com prévia do dispositivo e atualização em tempo real.
3. Garantir segurança na rede local com pareamento via QR Code, tokens revogáveis por dispositivo e catálogo fechado de ações.
4. Manter identidade visual consistente por meio de design tokens compartilhados e arquitetura modular testada desde a base.

Para detalhes completos de requisitos e regras, consulte [`docs/PRD.md`](docs/PRD.md) e [`docs/RULES.md`](docs/RULES.md).

---

## Funcionalidades implementadas

O repositório está em desenvolvimento ativo. Você edita o deck na central web, ele é salvo no PC e o celular atualiza na hora, sem reiniciar nada:

- **Monorepo e governança de código**:
  - Workspaces configurados com `pnpm`, TypeScript base compartilhado (`packages/config`), ESLint, Prettier, Husky, `lint-staged` e `commitlint` (Conventional Commits).
  - Pipeline de CI no GitHub Actions em [`.github/workflows/ci.yml`](.github/workflows/ci.yml) executando build de pacotes, lint, typecheck, testes, build geral e auditoria de dependências.
  - Script de diagnóstico de ambiente em [`scripts/doctor.mjs`](scripts/doctor.mjs) (`pnpm doctor`).
- **Contratos compartilhados (`packages/shared`)**:
  - Schemas Zod para validação de ações (`ActionSchema`), páginas e botões (`layout.ts`), protocolo WebSocket (`protocol.ts`), contratos de API (`api.ts`), teclas permitidas (`keys.ts`), registro curado de ícones (`icon-registry.ts`) e códigos de erro (`errors.ts`).
  - Biblioteca com **65 botões prontos** em `packages/shared/src/default-library.ts`.
- **Design System (`packages/design-tokens`)**:
  - Tokens de cores, tipografia, espaçamento, raios e movimento em TypeScript, com geração automática de variáveis CSS (`tokens.css` e `tailwind.css`).
- **Central Web (`apps/web`)**:
  - Roteamento com TanStack Router para Visão Geral (`/`), Construtor do Deck (`/deck`), Páginas (`/paginas`), Biblioteca (`/biblioteca`), Botões Personalizados (`/personalizados`), Dispositivos (`/dispositivos`) e Configurações (`/configuracoes`).
  - Acesso por PIN, criado só no próprio PC.
  - Construtor visual de grade, editor de botões (nome, ícone ou logotipo, cor e ação), gravação de atalhos, "Testar agora", biblioteca com favoritos e botões personalizados.
  - Pareamento por QR Code, lista de aparelhos com status, renomear e remover, e as últimas ações ao vivo.
- **Mobile (`apps/mobile`)**:
  - Painel em paisagem com grade 4×3 paginada por deslize, logotipos oficiais, leitura do QR Code pela câmera, toque enviado ao PC, atualização ao vivo, reconexão automática e configurações, com `expo-router`. O token fica no `expo-secure-store`.
- **Server (`apps/server`)**:
  - Deck, biblioteca, aparelhos e atividade em SQLite, com migrations versionadas. Entrega a central web no mesmo endereço.
  - Pareamento por QR Code na web e no terminal (código de uso único, 2 minutos), token por aparelho guardado só como hash, remoção imediata, acesso restrito à rede local e limite de tentativas.
  - Socket.IO (`/device` e `/admin`) com confirmação de cada toque, sem repetir pedidos, e execução no Windows: mídia, volume, atalhos, bloquear, suspender, abrir aplicativos e sites.
  - `spikes/`: protótipos de validação técnica para execução de comandos no Windows (`spikes/s1-windows`) e latência de rede via Socket.IO (`spikes/s2-network`).

---

## Funcionalidades planejadas

As funcionalidades abaixo estão especificadas na documentação ([`docs/PRD.md`](docs/PRD.md), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) e [`docs/TASKS.md`](docs/TASKS.md)), mas **ainda não foram implementadas** no código:

- **Central web e servidor**:
  - Envio de imagens próprias para os botões (WebP), grades de outros tamanhos, arrastar só com o teclado e a tela completa de Atividade.
- **Aplicativo Mobile completo (Fases 1B e 3)**:
  - Estados executando/sucesso/erro dos botões, `keep-awake` e cache offline com `AsyncStorage`.
- **Testes de ponta a ponta (Fase 3)**:
  - Playwright na web e Maestro no celular.
- **Pós-MVP**:
  - Aplicativo de bandeja (system tray) com inicialização automática no Windows, TLS autoassinado com pinning via QR, importação do backup JSON (exportar já funciona), macros de múltiplos passos e integração com OBS/players de mídia.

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
| **Servidor Windows**   | `apps/server`            | Node.js 22+, NestJS 12, Express (`@nestjs/platform-express`), Socket.IO, Zod, SQLite, Drizzle ORM, `oxlint`                                              |
| **Contratos**          | `packages/shared`        | TypeScript, Zod (`zod@4`), `tsup`, Vitest                                                                                                                |
| **Design Tokens**      | `packages/design-tokens` | TypeScript, CSS Custom Properties, `tsup`, Vitest                                                                                                        |

---

## Arquitetura e comunicação

A arquitetura do TapDeck segue o princípio **local-first**: o servidor no Windows é a única fonte da verdade e os clientes nunca enviam comandos arbitrários — apenas o identificador do botão pressionado (`buttonId`). Toda a comunicação de contratos é tipada e validada por schemas compartilhados em [`packages/shared`](packages/shared).

```mermaid
flowchart LR
  subgraph Mobile["Android (apps/mobile)"]
    M["Expo / React Native<br/>Painel de botões"]
  end

  subgraph Web["Navegador (apps/web)"]
    W["React + Vite<br/>Central de configuração"]
  end

  subgraph Windows["PC Windows (apps/server)"]
    S["Servidor NestJS<br/>API REST + WebSocket"]
    DB[("SQLite / Drizzle")]
    PA["WindowsPlatformAdapter"]
    S --- DB
    S --> PA
  end

  W -->|HTTP + WebSocket| S
  M -->|HTTP + WebSocket · Wi-Fi local| S
```

> **Estado atual:** as três partes já conversam. O que falta está em [`docs/TASKS.md`](docs/TASKS.md).

Documentação complementar de arquitetura:

- Arquitetura detalhada e modelo de dados: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Diretrizes visuais e tokens: [`docs/DESIGN.md`](docs/DESIGN.md)
- Resultados e estrutura dos spikes técnicos: [`docs/spikes.md`](docs/spikes.md)
- Decisão sobre o banco de dados: [`docs/adr/0003-sqlite-drizzle.md`](docs/adr/0003-sqlite-drizzle.md)
- Decisão de execução de teclas no Windows: [`docs/adr/0009-teclas-no-windows.md`](docs/adr/0009-teclas-no-windows.md)

---

## Estrutura de diretórios

```text
TapDeck/
├─ .github/
│  └─ workflows/
│     └─ ci.yml                 # Pipeline de CI (lint, typecheck, test, build, audit)
├─ apps/
│  ├─ mobile/                   # Aplicativo Android (Expo / React Native)
│  ├─ server/                   # Servidor local Windows (NestJS)
│  └─ web/                      # Central de configuração web (React + Vite + Tailwind)
├─ docs/
│  ├─ adr/                      # Architecture Decision Records (ADR-003, ADR-009)
│  ├─ ARCHITECTURE.md           # Arquitetura alvo, banco, protocolo e segurança
│  ├─ DESIGN.md                 # Princípios visuais, paleta, tipografia e componentes
│  ├─ PRD.md                    # Requisitos do produto e escopo do MVP
│  ├─ RULES.md                  # Regras de engenharia e contribuição
│  ├─ spikes.md                 # Registro dos spikes da Fase 0
│  └─ TASKS.md                  # Plano de execução por fases e tarefas
├─ packages/
│  ├─ config/                   # tsconfig.base.json compartilhado
│  ├─ design-tokens/            # Tokens de design em TS e CSS gerado
│  └─ shared/                   # Schemas Zod, biblioteca de 65 botões, protocolo e erros
├─ scripts/
│  ├─ build-brand-icons.mjs     # Gera os logotipos do celular a partir dos da web
│  ├─ doctor.mjs                # Diagnóstico de ambiente e interfaces de rede
│  └─ windows-firewall.ps1      # Libera a porta do servidor em redes privadas
├─ spikes/
│  ├─ mobile/                   # Tela descartável de validação no Expo (arquivada)
│  ├─ s1-windows/               # Testes de execução de teclas/ações no Windows
│  └─ s2-network/               # Testes de latência Socket.IO na LAN
├─ .npmrc                       # node-linker=hoisted para compatibilidade com Metro/Expo
├─ .nvmrc                       # Versão recomendada do Node.js (24)
├─ package.json                 # Scripts globais do monorepo
└─ pnpm-workspace.yaml          # Definição dos workspaces (apps/* e packages/*)
```

---

## Pré-requisitos

- **Windows 10/11** (obrigatório para o servidor executar ações nativas; **não** execute o servidor dentro do WSL).
- **Node.js 24** (recomendado; consulte [`.nvmrc`](.nvmrc)).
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

- O projeto não utiliza arquivos `.env` obrigatórios no estágio atual.
- O servidor usa a porta `3737`. Porta, pasta de dados e IP do QR Code mudam por variáveis `TAPDECK_*`, listadas em [`apps/server/README.md`](apps/server/README.md#configuração).
- O arquivo [`.npmrc`](.npmrc) define `node-linker=hoisted` para compatibilidade do Metro bundler (Expo) com o monorepo.

Execute o diagnóstico de ambiente para validar versões de ferramentas, sistema operacional e endereços IPv4 privados da rede local:

```powershell
pnpm doctor
```

---

## Execução do projeto

### Usar o celular como painel

O PC e o celular precisam estar na mesma rede. No celular, instale o **Expo Go**.

1. No PC, inicie o servidor. Ele compila tudo, então a primeira vez demora mais:

```powershell
pnpm start:server
```

2. Abra `http://localhost:3737` no navegador do PC e crie o seu PIN.

3. Em outro terminal, inicie o aplicativo e abra-o no celular pelo Expo Go:

```powershell
pnpm dev:mobile
```

4. Na central web, vá em **Dispositivos**, clique em **Conectar aparelho**. No aplicativo, toque em **Escanear QR Code** e aponte para a tela. O código vale por 2 minutos.

Pronto: o que você mudar em **Meu Deck** aparece no celular na hora.

**Vai usar os botões do OBS ou do Discord?** Eles enviam teclas que não existem no seu teclado (F13 a F24), então é preciso ligar cada uma à função. Coloque o botão no Deck, abra os atalhos do programa (OBS: **Configurações › Teclas de atalho**; Discord: **Configurações › Teclas de atalho**), clique no campo da função e toque no botão no celular. Se o OBS estiver aberto como administrador, as teclas não chegam nele.

**Esqueceu o PIN?** Pare o servidor, rode `pnpm reset:pin` e crie outro ao abrir a central.

**Atualizou o código ou trocou um logotipo?** Pare os dois comandos acima com `Ctrl+C`, rode-os de novo e reabra o aplicativo no celular. Enquanto isso não é feito, o celular continua com a versão antiga. Os logotipos ficam em `apps/web/public/assets/icons`, e o `pnpm dev:mobile` gera os do celular a partir deles.

**O celular não encontra o PC?** Confira se a rede está como _Privada_ no Windows e libere a porta, em um PowerShell aberto como administrador:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\windows-firewall.ps1
```

Roteadores com "isolamento de clientes" e redes de convidados também impedem a conexão. Use só em redes de confiança: a comunicação ainda não é criptografada.

### Desenvolvimento

Cada aplicação do monorepo possui um script dedicado na raiz:

```powershell
# Central Web (Vite). Precisa do servidor rodando em outro terminal
pnpm dev:web

# Servidor NestJS (modo watch)
pnpm dev:server

# Aplicativo Mobile (Expo)
pnpm dev:mobile

# Aplicativo Mobile com dados simulados, sem o servidor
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

- **`packages/shared`** (Vitest): testes de contratos Zod, layout, protocolo e validação dos 65 botões da biblioteca.
- **`packages/design-tokens`** (Vitest): testes dos tokens de design.
- **`apps/web`** (Vitest + Testing Library): PIN, edição do deck, biblioteca, páginas, dispositivos, ícones e contraste, com um servidor falso em memória.
- **`apps/mobile`** (Jest + `jest-expo` + Testing Library): grade, leitura do QR Code, conexão com o servidor (rede simulada), modo offline e navegação entre as telas.
- **`apps/server`** (Jest + Supertest + `socket.io-client`): PIN, layout, biblioteca, pareamento e execução das ações, com um Windows simulado e um banco temporário. Os fluxos completos do celular e da web estão em `test/`.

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

- [x] **Fase 0 — Fundação**: monorepo `pnpm`, configurações compartilhadas, `@tapdeck/design-tokens`, `@tapdeck/shared` v0, CI no GitHub Actions, scaffold dos apps e estrutura de spikes.
- [ ] **Fase 1 — Interfaces**: telas da web e do celular _(falta: imagens próprias, tamanho da grade, estados do botão e cache offline)_.
- [ ] **Fase 2 — Servidor Windows**: SQLite + Drizzle ORM, autenticação por PIN, CRUD de layout, assets, pareamento por QR Code, Socket.IO e `WindowsPlatformAdapter` _(falta: envio de imagens)_.
- [ ] **Fase 3 — Integração e E2E**: comunicação real entre web, mobile e server _(feita)_, cache offline, reconexão automática, testes Playwright/Maestro e checklist manual no Windows.
- [ ] **Fase 4 — Qualidade, segurança e vitrine**: revisão de segurança, medição de performance no Galaxy A10, acessibilidade, scripts de inicialização/firewall e release `v0.1.0`.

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

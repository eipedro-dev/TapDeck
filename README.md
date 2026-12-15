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

O repositório encontra-se em desenvolvimento ativo, com a fundação do monorepo concluída, pacotes compartilhados implementados e a interface web já estruturada com estado local/simulado:

- **Monorepo e governança de código**:
  - Workspaces configurados com `pnpm`, TypeScript base compartilhado (`packages/config`), ESLint, Prettier, Husky, `lint-staged` e `commitlint` (Conventional Commits).
  - Pipeline de CI no GitHub Actions em [`.github/workflows/ci.yml`](.github/workflows/ci.yml) executando build de pacotes, lint, typecheck, testes, build geral e auditoria de dependências.
  - Script de diagnóstico de ambiente em [`scripts/doctor.mjs`](scripts/doctor.mjs) (`pnpm doctor`).
- **Contratos compartilhados (`packages/shared`)**:
  - Schemas Zod para validação de ações (`ActionSchema`), páginas e botões (`layout.ts`), protocolo WebSocket (`protocol.ts`), contratos de API (`api.ts`), teclas permitidas (`keys.ts`), registro curado de ícones (`icon-registry.ts`) e códigos de erro (`errors.ts`).
  - Catálogo inicial com **24 botões prontos** em `packages/shared/src/library.ts`.
- **Design System (`packages/design-tokens`)**:
  - Tokens de cores, tipografia, espaçamento, raios e movimento em TypeScript, com geração automática de variáveis CSS (`tokens.css` e `tailwind.css`).
- **Central Web (`apps/web`) — interface com estado local**:
  - Roteamento com TanStack Router para Visão Geral (`/`), Construtor do Deck (`/deck`), Páginas (`/paginas`), Biblioteca (`/biblioteca`), Botões Personalizados (`/personalizados`), Dispositivos (`/dispositivos`) e Configurações (`/configuracoes`).
  - Construtor visual de grade, editor de botões (rótulo, ícone, cor e ação), prévia do dispositivo mobile, biblioteca de atalhos e suporte a tema escuro.
- **Mobile (`apps/mobile`) e Server (`apps/server`) — estrutura inicial e spikes**:
  - `apps/mobile`: app Expo inicializado com `SpikeScreen.tsx` (validação de rede Socket.IO, câmera para QR Code e grade animada com Reanimated) e teste de renderização (`App.test.tsx`).
  - `apps/server`: aplicação NestJS inicializada com módulo base, endpoint raiz retornando metadados e `PROTOCOL_VERSION`, além de testes unitários e E2E de scaffold.
  - `spikes/`: protótipos de validação técnica para execução de comandos no Windows (`spikes/s1-windows`) e latência de rede via Socket.IO (`spikes/s2-network`).

---

## Funcionalidades planejadas

As funcionalidades abaixo estão especificadas na documentação ([`docs/PRD.md`](docs/PRD.md), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) e [`docs/TASKS.md`](docs/TASKS.md)), mas **ainda não foram implementadas** no código:

- **Servidor NestJS completo (Fase 2)**:
  - Persistência em SQLite com Drizzle ORM e `better-sqlite3`.
  - Autenticação de administrador por PIN (`scrypt` + cookie `HttpOnly`) com bloqueio progressivo e restrição de setup inicial ao loopback.
  - Endpoints REST completos de layout, upload/entrega de assets (WebP) e logs de atividade.
  - Gateways Socket.IO (`/device` e `/admin`) com pareamento por QR Code (token único, expiração de 2 minutos), revogação imediata de dispositivos, idempotência por `requestId` e restrição a IPs privados/loopback.
  - `PlatformAdapter` e `WindowsPlatformAdapter` usando sessão persistente do PowerShell (`spawn` sem `shell: true`, conforme decidido em [`docs/adr/0009-teclas-no-windows.md`](docs/adr/0009-teclas-no-windows.md)).
- **Aplicativo Mobile completo (Fases 1B e 3)**:
  - Shell de produção com navegação, tela de pareamento via QR Code, grade paginada por deslize, feedback háptico (`expo-haptics`), `keep-awake`, cache offline com `AsyncStorage` e reconexão automática com Socket.IO real.
- **Integração Web ↔ Server real e E2E (Fase 3)**:
  - Substituição do estado local/simulado da web por cliente HTTP/WebSocket real (`TapdeckApi`), atualização em tempo real entre web e celular, testes E2E com Playwright e Maestro, e scripts auxiliares (`scripts/start.ps1` e `scripts/windows-firewall.ps1`).
- **Pós-MVP**:
  - Aplicativo de bandeja (system tray) com inicialização automática no Windows, TLS autoassinado com pinning via QR, importação/exportação JSON, macros de múltiplos passos e integração com OBS/players de mídia.

---

## Demonstração visual

> [!NOTE]
> Os screenshots e gravações de tela oficiais serão adicionados aqui assim que a integração ponta a ponta entre a central web, o servidor e o aplicativo mobile estiver concluída.

|                          Central Web (`apps/web`)                          |                     Painel Mobile (`apps/mobile`)                     |
| :------------------------------------------------------------------------: | :-------------------------------------------------------------------: |
| _Espaço reservado para captura de tela do construtor de deck e biblioteca_ | _Espaço reservado para captura de tela da grade de botões no Android_ |

---

## Tecnologias utilizadas

| Camada                 | Pacote / Pasta           | Principais tecnologias                                                                                                   |
| :--------------------- | :----------------------- | :----------------------------------------------------------------------------------------------------------------------- |
| **Monorepo & Tooling** | Raiz / `packages/config` | `pnpm` workspaces (`pnpm@12.25.1`), TypeScript, ESLint, Prettier, Husky, `lint-staged`, `commitlint`                     |
| **Central Web**        | `apps/web`               | React 19, Vite 8, Tailwind CSS v4, TanStack Router, TanStack Query, Radix UI, Lucide React, Reicon (`reicon-react`), Zod |
| **App Mobile**         | `apps/mobile`            | Expo (`~58`), React Native (`0.88`), React 19, React Native Reanimated, `expo-camera`, `socket.io-client`                |
| **Servidor Windows**   | `apps/server`            | Node.js 22+, NestJS 12, Express (`@nestjs/platform-express`), `oxlint` _(planejado: SQLite, Drizzle ORM, Socket.IO)_     |
| **Contratos**          | `packages/shared`        | TypeScript, Zod (`zod@4`), `tsup`, Vitest                                                                                |
| **Design Tokens**      | `packages/design-tokens` | TypeScript, CSS Custom Properties, `tsup`, Vitest                                                                        |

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
    S["Servidor NestJS<br/>API REST + WebSocket (planejado)"]
    DB[("SQLite / Drizzle<br/>(planejado)")]
    PA["WindowsPlatformAdapter<br/>(planejado)"]
    S --- DB
    S --> PA
  end

  W -->|HTTP + WebSocket · Rede local| S
  M -->|HTTP + WebSocket · Wi-Fi local| S
```

> **Estado atual:** `apps/web` opera com estado local em memória/navegador, `apps/mobile` executa a tela de spike de rede/QR/grade e `apps/server` está em estágio inicial (scaffold NestJS). A integração completa via API REST e Socket.IO faz parte das Fases 2 e 3 em [`docs/TASKS.md`](docs/TASKS.md).

Documentação complementar de arquitetura:

- Arquitetura detalhada e modelo de dados: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Diretrizes visuais e tokens: [`docs/DESIGN.md`](docs/DESIGN.md)
- Resultados e estrutura dos spikes técnicos: [`docs/spikes.md`](docs/spikes.md)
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
│  ├─ adr/                      # Architecture Decision Records (ADR-0000, ADR-0009)
│  ├─ ARCHITECTURE.md           # Arquitetura alvo, banco, protocolo e segurança
│  ├─ DESIGN.md                 # Princípios visuais, paleta, tipografia e componentes
│  ├─ PRD.md                    # Requisitos do produto e escopo do MVP
│  ├─ RULES.md                  # Regras de engenharia e contribuição
│  ├─ spikes.md                 # Registro dos spikes da Fase 0
│  └─ TASKS.md                  # Plano de execução por fases e tarefas
├─ packages/
│  ├─ config/                   # tsconfig.base.json compartilhado
│  ├─ design-tokens/            # Tokens de design em TS e CSS gerado
│  └─ shared/                   # Schemas Zod, biblioteca de 24 botões, protocolo e erros
├─ scripts/
│  └─ doctor.mjs                # Diagnóstico de ambiente e interfaces de rede
├─ spikes/
│  ├─ mobile/                   # Tela descartável de validação no Expo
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
- A porta HTTP padrão do `apps/server` pode ser ajustada pela variável de ambiente `PORT` (padrão: `3000`).
- O arquivo [`.npmrc`](.npmrc) define `node-linker=hoisted` para compatibilidade do Metro bundler (Expo) com o monorepo.

Execute o diagnóstico de ambiente para validar versões de ferramentas, sistema operacional e endereços IPv4 privados da rede local:

```powershell
pnpm doctor
```

---

## Execução do projeto

Cada aplicação do monorepo possui um script dedicado na raiz:

```powershell
# Central Web (Vite)
pnpm dev:web

# Servidor NestJS (modo watch)
pnpm dev:server

# Aplicativo Mobile (Expo)
pnpm dev:mobile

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

- **`packages/shared`** (Vitest): testes de contratos Zod, layout, protocolo e validação dos 24 botões da biblioteca.
- **`packages/design-tokens`** (Vitest): testes dos tokens de design.
- **`apps/web`** (Vitest + Testing Library): testes de roteamento, dashboard, modelo de deck, ícones e contraste de rótulos.
- **`apps/mobile`** (Jest + `jest-expo` + Testing Library): teste inicial de renderização do app.
- **`apps/server`** (Jest + Supertest): testes unitários (`app.controller.spec.ts`) e E2E (`test/app.e2e-spec.ts`).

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
- [ ] **Fase 1 — Interfaces (`MockApi`)**: conclusão completa dos fluxos web e mobile desacoplados do servidor real _(UI web já iniciada em `apps/web`)_.
- [ ] **Fase 2 — Servidor Windows**: SQLite + Drizzle ORM, autenticação por PIN, CRUD de layout, assets, pareamento por QR Code, Socket.IO e `WindowsPlatformAdapter`.
- [ ] **Fase 3 — Integração e E2E**: comunicação real entre web, mobile e server, cache offline, reconexão automática, testes Playwright/Maestro e checklist manual no Windows.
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

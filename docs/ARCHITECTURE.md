# Tapdeck — Arquitetura

> **Versão:** 0.1 (rascunho) · **Data:** 2026-12-02
> **Relacionados:** [PRD](./PRD.md) · [DESIGN](./DESIGN.md) · [RULES](./RULES.md) · [TASKS](./TASKS.md)
>
> Decisões marcadas como **Proposta** ainda precisam de validação (spikes da Fase 0 em TASKS).

---

## 1. Visão geral

```mermaid
flowchart LR
  subgraph Phone["Android (Galaxy A10)"]
    M["apps/mobile<br/>Expo / React Native"]
  end
  subgraph PC["PC Windows (sessão do usuário)"]
    S["apps/server<br/>NestJS"]
    DB[("SQLite")]
    P["PlatformAdapter<br/>Windows"]
    W["apps/web<br/>build estático"]
    S --- DB
    S --> P
    S -. serve .-> W
  end
  B["Navegador<br/>Central web"] -->|HTTP + WebSocket| S
  M -->|HTTP + WebSocket · Wi-Fi local| S
```

Princípios:

1. **Servidor é a fonte da verdade.** Web e mobile só consomem e editam via API.
2. **O cliente nunca diz o que executar**, apenas qual botão foi tocado (`buttonId`). O servidor busca a ação no banco.
3. **Contratos únicos** em `packages/shared` (schemas zod) usados por web, mobile e server.
4. **Tudo que é Windows fica atrás de um `PlatformAdapter`** (testável com um adapter falso).
5. **Local-first:** rede local, sem nuvem, sem telemetria.

## 2. Stack

| Camada | Escolha | Por quê | Status |
|---|---|---|---|
| Monorepo | **pnpm workspaces** (Turborepo só se o cache de build fizer falta) | Simples, rápido, sem camada extra. | Proposta |
| Linguagem | **TypeScript** estrito em tudo | Contratos compartilhados. | Decidido |
| Mobile | **Expo + React Native**, expo-router, Reanimated, expo-linear-gradient, expo-camera, `Vibration` (React Native), expo-secure-store, expo-keep-awake, AsyncStorage, **Reicon** (`reicon-react-native`) | Já escolhido; Reanimated roda animações na thread de UI (importante no A10). | Decidido (libs: proposta) |
| Web | **React + Vite + Tailwind**, TanStack Router, TanStack Query, react-hook-form + zod, shadcn/ui, **Reicon** (`reicon-react`) | Query guarda os dados do servidor; o estado local do editor cabe no próprio React, sem Zustand. O arrastar usa o HTML nativo; o dnd-kit entra com o suporte a teclado. | Decidido |
| Server | **NestJS** (Node LTS) + `@nestjs/websockets` (Socket.IO) | Você já conhece Nest; módulos, DI e testes combinam com "arquitetura modular" e o portfólio. | Proposta |
| Banco | **SQLite** via **Drizzle ORM + better-sqlite3** | Leve, sem engine extra ([ADR-003](./adr/0003-sqlite-drizzle.md)). | Decidido |
| Tempo real | **Socket.IO** | Já escolhido; reconexão, acks e namespaces prontos. | Decidido |
| Validação | **zod** nas bordas (API, WS, formulários) | Um schema serve para runtime e tipos. | Proposta |
| Logs | **pino** com redaction de segredos | | Proposta |
| Testes | Vitest (shared, design-tokens, web), **Jest** (server: já vem no Nest e evita configurar decorators no Vitest), jest-expo + RNTL (mobile), supertest + socket.io-client (integração), Playwright (E2E web), Maestro (E2E mobile) | Veja §10. | Proposta |

> Versões: fixar pelo lockfile na criação do projeto (Node LTS atual, Expo SDK estável mais recente). Não copiar versões deste documento.

## 3. Estrutura do repositório

```
tapdeck/
├─ apps/
│  ├─ mobile/            # Expo (painel)
│  ├─ web/               # Vite (central de configuração)
│  └─ server/            # NestJS (roda no Windows)
├─ packages/
│  ├─ shared/            # schemas zod, tipos, protocolo, biblioteca (65), erros
│  ├─ design-tokens/     # cores, tipografia, espaçamento, motion (fonte única)
│  └─ config/            # tsconfig base, eslint, prettier
├─ docs/                 # PRD, ARCHITECTURE, DESIGN, RULES, TASKS, ADRs, spikes
├─ scripts/              # start.ps1, windows-firewall.ps1
├─ .github/workflows/    # CI
├─ pnpm-workspace.yaml
└─ README.md
```

Nota: se o Metro (Expo) não resolver módulos com pnpm, usar `node-linker=hoisted` no `.npmrc`.

### Dependências permitidas entre pacotes

```
apps/web     → shared, design-tokens
apps/mobile  → shared, design-tokens
apps/server  → shared
shared       → (nada interno; sem React, sem Nest)
design-tokens→ (nada interno)
```
`apps/*` nunca importam outro `apps/*`. `packages/*` nunca importam `apps/*`.

## 4. Contratos compartilhados (`packages/shared`)

```
src/
├─ actions.ts     # ActionSchema (union discriminada)
├─ layout.ts      # Page, Button, Layout
├─ protocol.ts    # eventos WS, ack, versão do protocolo
├─ api.ts         # DTOs REST + interface TapdeckApi (HTTP real e MockApi)
├─ library.ts     # LibraryItem: botões prontos e personalizados
├─ default-library.ts # os 65 botões prontos
├─ default-layout.ts  # deck inicial: Principal e Mídia
├─ icon-registry.ts # ícones Reicon e os 19 logotipos permitidos (cada app mapeia nome → imagem)
├─ errors.ts      # códigos de erro estáveis
└─ index.ts
```

Modelo de ação (fechado; qualquer tipo novo exige schema + executor + teste):

```ts
import { z } from 'zod';

export const MediaCommand = z.enum([
  'volume_up', 'volume_down', 'mute', 'play_pause', 'next', 'previous', 'stop',
]);
export const SystemCommand = z.enum(['lock', 'sleep']);

// Teclas conhecidas (Ctrl, Shift, Alt, Win, A-Z, 0-9, F1-F24, PrintScreen, Esc, Tab, ...)
export const KeyName = z.enum([/* lista fechada em keys.ts */ 'Ctrl', 'Shift', 'Alt', 'Win', 'Esc', 'Tab', 'PrintScreen' /* ... */]);

// No MVP só protocolos allowlisted (ex.: ms-settings). Protocolos arbitrários podem ser perigosos.
export const AppTarget = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('path'), value: z.string().max(260).regex(/\.(exe|lnk)$/i) }),
  z.object({ kind: z.literal('uwp'), value: z.string().max(256) }),        // AUMID
  z.object({ kind: z.literal('protocol'), value: z.enum(['ms-settings:']) }),
]);

export const ActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('media'),   command: MediaCommand }),
  z.object({ type: z.literal('system'),  command: SystemCommand }),
  z.object({ type: z.literal('hotkey'),  keys: z.array(KeyName).min(1).max(5) }),
  z.object({ type: z.literal('open_app'), target: AppTarget }),            // sem argumentos no MVP
  z.object({ type: z.literal('open_url'), url: z.string().max(2048).url().regex(/^https?:\/\//i) }),
]);
export type Action = z.infer<typeof ActionSchema>;
```

`open_app` **não aceita argumentos** no MVP para não virar um "executar comando" disfarçado (decisão de adiar comando personalizado).

## 5. Servidor (`apps/server`)

### 5.1 Módulos (NestJS)

```
src/
├─ main.ts
├─ app.module.ts
├─ config/            # env, diretórios (%APPDATA%\Tapdeck), porta
├─ common/            # filtro de erros, rate limit, checagem de rede local, Host e Origin
├─ database/          # Drizzle, schema e migrations
├─ auth/              # PIN, bloqueio progressivo, sessão, AdminGuard
├─ pairing/           # sessões de pareamento, claim
├─ devices/           # lista, renomear, revogar, presença, AdminOrDeviceGuard
├─ layout/            # pages + buttons + revision
├─ library/           # biblioteca padrão, personalizados e favoritos
├─ server-info/       # nome, versão e endereço do PC
├─ web/               # entrega o build da central web
├─ assets/            # upload e entrega de imagens (planejado)
├─ actions/           # ActionDispatcher + executors
├─ platform/          # PlatformAdapter (interface), WindowsPlatformAdapter, FakePlatformAdapter
├─ realtime/          # gateways /device e /admin, "Testar agora"
├─ activity/          # action_logs
└─ health/
```

Regras: controller fino → service → repositório. Nada de lógica de negócio em gateway/controller.

**Falta:** só `assets`. Regras que valem em todo o servidor:

- Uma mudança no layout passa por `LayoutService.change()`, que roda em uma transação, sobe a `revision` e avisa o celular e a web.
- `AdminGuard` exige a sessão da web. `AdminOrDeviceGuard` aceita também o token do celular e só protege o `GET /layout`, a única rota que os dois usam.
- No primeiro início, o banco recebe o deck de `DEFAULT_LAYOUT` e os aparelhos do antigo `devices.json`, que é renomeado para `devices.json.importado`.

### 5.2 Modelo de dados (SQLite)

O schema real está em `apps/server/src/database/schema.ts`; mudou, gere a migration com `pnpm --filter @tapdeck/server db:generate`.

| Tabela | O que guarda |
|---|---|
| `settings` | Chave e valor: hash do PIN (scrypt) e `layout_revision`. |
| `pages` | Nome, linhas, colunas e posição. |
| `buttons` | Página, linha e coluna (únicas juntas), nome, ícone, cor, `gradient`, `label_color`, `action_json` e `library_key` (de onde veio). Excluir a página exclui os botões. |
| `library_items` | Biblioteca: padrões (`custom = 0`) e personalizados (`custom = 1`), com `favorite`. `template` marca os modelos que pedem um dado ao adicionar. |
| `devices` | Nome, `token_hash` (SHA-256; o token nunca é guardado), última conexão e `revoked_at`. |
| `admin_sessions` | `token_hash` e validade das sessões da web (30 dias). |
| `action_logs` | Aparelho, botão (com o nome na hora do toque), tipo, resultado e duração. Guardado por 30 dias. |
| `assets` | Planejada, junto com o envio de imagens. |

Os códigos de pareamento ficam só na memória: valem 2 minutos e reiniciar o servidor deve mesmo invalidá-los. `action_json` é conferido com o `ActionSchema` ao gravar e de novo antes de executar.

`layout_revision` sobe em qualquer mudança em `pages`/`buttons`. Migrations versionadas pelo Drizzle; WAL ligado; chaves estrangeiras ligadas (`PRAGMA foreign_keys = ON`).

### 5.3 API REST (`/api`)

| Método e rota | Auth | Descrição |
|---|---|---|
| `GET /health` | — | Liveness. |
| `POST /setup/pin` | **loopback** e só se ainda não configurado | Define o PIN de admin. |
| `POST /auth/login` · `GET /auth/me` | — | Entra com o PIN (cookie HttpOnly, SameSite=Strict); diz se há PIN e sessão. |
| `POST /auth/logout` · `POST /auth/pin` | admin | Sai; troca o PIN e encerra as outras sessões. |
| `GET /server-info` | admin | Nome, versão, IP e porta. |
| `GET /layout` | admin ou device | Snapshot `{ revision, pages[ { buttons[] } ] }`. |
| `POST /pages` · `PATCH /pages/:id` · `DELETE /pages/:id` · `PUT /pages/reorder` | admin | CRUD de páginas; `copyFrom` duplica. |
| `POST /pages/:id/buttons` · `PATCH /buttons/:id` · `DELETE /buttons/:id` · `POST /buttons/:id/move` | admin | CRUD de botões; mover para uma célula ocupada troca os dois. |
| `POST /buttons/:id/test` | admin | Executa a ação ("Testar agora"). |
| `GET /library` · `POST /library` · `PATCH /library/:key` · `DELETE /library/:key` | admin | Biblioteca; só os personalizados podem mudar. |
| `PUT /library/:key/favorite` | admin | Marca ou desmarca o favorito. |
| `POST /assets` · `GET /assets/:id` | admin / admin ou device | Planejado: upload (multipart) e entrega com cache por hash. |
| `POST /pairing` | admin | Cria sessão de pareamento → conteúdo do QR, endereço e validade. |
| `POST /pairing/claim` | público, **rate limit** | Troca o código por token de dispositivo. |
| `GET /devices` · `PATCH /devices/:id` · `DELETE /devices/:id` | admin | Lista, renomeia, **revoga**. |
| `GET /activity` | admin | Últimas ações, com cursor para paginar. |

Erros no formato `{ code, message, details? }` com `code` estável (ex.: `VALIDATION_ERROR`, `UNAUTHORIZED`, `PAIRING_EXPIRED`, `ACTION_FAILED`, `PROTOCOL_MISMATCH`, `RATE_LIMITED`).

### 5.4 Tempo real (Socket.IO)

Namespaces: **`/device`** (celulares, auth por token) e **`/admin`** (web, auth por cookie).

| Evento | Direção | Payload |
|---|---|---|
| `button:press` | device → server | `{ requestId (uuid), buttonId }` com **ack** `{ ok, errorCode?, durationMs }` |
| `layout:changed` | server → device/admin | `{ revision }` (cliente busca `GET /layout`) |
| `device:presence` | server → admin | `{ deviceId, online, lastSeenAt }` |
| `activity:new` | server → admin | linha de `action_logs` |
| `server:hello` | server → device | `{ serverName, protocolVersion, revision }` |

Regras: `requestId` repetido em 10 s é ignorado (idempotência); cooldown por botão (~150 ms); limite de pedidos por dispositivo; handshake com `{ token, protocolVersion }` e rejeição com `PROTOCOL_MISMATCH` se incompatível.

### 5.5 Fluxo de execução

```mermaid
sequenceDiagram
  participant M as Mobile
  participant S as Server
  participant A as PlatformAdapter
  M->>M: Animação local de toque (imediata)
  M->>S: button:press {requestId, buttonId}
  S->>S: Valida token, rate limit, requestId
  S->>S: Busca botão no SQLite e valida action_json
  S->>A: execute(action)
  A-->>S: ok / erro
  S-->>M: ack {ok, errorCode?, durationMs}
  S->>S: Registra em action_logs
  M->>M: Estado de sucesso/erro no botão
```

### 5.6 PlatformAdapter e Windows

```ts
export interface PlatformAdapter {
  pressKeys(keys: KeyName[]): Promise<void>;
  mediaKey(cmd: MediaCommand): Promise<void>;
  lock(): Promise<void>;
  sleep(): Promise<void>;
  openApp(target: AppTarget): Promise<void>;
  openUrl(url: string): Promise<void>;
}
```
Implementações: `WindowsPlatformAdapter` (real) e `FakePlatformAdapter` (grava chamadas; usado em testes, CI e desenvolvimento fora do Windows). Cada `Executor` (media, system, hotkey, open_app, open_url) valida a ação de novo, chama o adapter e converte exceções em `ACTION_FAILED`.

Mapeamento no Windows:

| Ação | Técnica |
|---|---|
| Teclas de mídia e volume | Injeção das teclas virtuais `VK_VOLUME_UP/DOWN/MUTE`, `VK_MEDIA_PLAY_PAUSE/NEXT_TRACK/PREV_TRACK/STOP`. |
| Atalhos (hotkey) | Injeção de teclado (ver ADR-009). |
| Bloquear | `rundll32.exe user32.dll,LockWorkStation` |
| Suspender | `rundll32.exe powrprof.dll,SetSuspendState 0,1,0` (com hibernação ativa, hiberna) |
| Abrir app (`path`) | `spawn(path, [], { detached: true, stdio: 'ignore', shell: false })` + `unref()`. Só o nome (`chrome.exe`) é procurado no registro (*App Paths*) e depois nos atalhos do Menu Iniciar; um `.lnk` abre pelo `explorer.exe`. Sem resultado, o toque devolve `ACTION_FAILED`. |
| Abrir app (`uwp`) | `spawn('explorer.exe', ['shell:AppsFolder\\<AUMID>'])` |
| Abrir app (`protocol`) | `spawn('explorer.exe', ['ms-settings:'])` (só allowlist) |
| Abrir URL | `spawn('explorer.exe', [url])` (http/https apenas) |

Limitações conhecidas:
- **O servidor deve rodar na sessão interativa do usuário.** Serviços do Windows rodam isolados (sessão 0) e não conseguem abrir janelas, bloquear a estação nem injetar teclas no desktop. Por isso **não** será um serviço (ADR-005).
- Janelas **elevadas** (administrador) ignoram teclas de um processo não elevado (UIPI).
- Volume absoluto (slider) exige a API de áudio do Windows; fica para o pós-MVP.
- Rodar o server dentro do **WSL2** não funciona para controlar o Windows. Em desenvolvimento, usar Node no Windows nativo (ou o `FakePlatformAdapter` para trabalhar a UI).

## 6. Web (`apps/web`)

```
src/
├─ api/            # cliente HTTP (TapdeckApi), Socket.IO, queries e serviços
├─ state/          # useDeck(), mudanças otimistas, status do servidor
├─ routes/         # uma tela por arquivo (TanStack Router)
├─ components/
│  ├─ tapdeck/     # telas de PIN, editor, grade, biblioteca, QR...
│  └─ ui/          # shadcn/ui
├─ lib/            # regras puras: aparência, grade, ações, ícones
├─ i18n/           # textos pt-BR
└─ test/           # servidor falso em memória e testes
```
- Nada fica no navegador: os dados vêm do servidor pelo TanStack Query e são recarregados por `layout:changed`, `device:presence` e `activity:new`.
- Mudança otimista (`state/use-optimistic-change.ts`): aparece na hora, vai ao servidor uma por vez e volta atrás se ele recusar. Texto digitado é salvo após 400 ms sem teclar. Vale a última gravação (*last write wins*).
- O editor só grava o que o contrato aceita: um campo inválido mostra o erro e o botão continua como estava.
- Imagens próprias (planejado): redimensionar para 256×256 (WebP) **no navegador** antes do upload; o servidor valida tipo real (magic bytes), tamanho (≤ 1 MB) e salva por hash.
- Em produção, o próprio servidor entrega o build estático; em desenvolvimento, o Vite encaminha `/api` e `/socket.io` para ele.

## 7. Mobile (`apps/mobile`)

```
app/                      # expo-router
├─ index.tsx              # decide: pareamento ou painel
├─ pair.tsx               # conexão: estado e como parear
├─ scan.tsx               # câmera que lê o QR
├─ panel.tsx              # grade + pager
└─ settings.tsx
src/
├─ features/{pairing,panel,settings}/
├─ core/                  # DeckService (interface), cliente do servidor, providers e hooks
├─ mocks/                 # serviço em memória, para mexer na UI sem o PC
├─ components/            # DeckButton, StatusPill, Screen
└─ i18n/
```
- As telas só conhecem a interface `DeckService` (`core/deck-service.ts`). `app/_layout.tsx` é o único ponto que escolhe a implementação: o cliente HTTP + Socket.IO ou, com `EXPO_PUBLIC_TAPDECK_MOCK=1`, o mock.
- Endereço e token do PC ficam em `expo-secure-store`. Planejado: layout em AsyncStorage (revisão + snapshot); imagens em cache de arquivo por `assetId`.
- Conexão: máquina de estados `idle → connecting → connected → reconnecting → offline`, com backoff exponencial limitado.
- Botão: `idle → pressing → executing → success | error → idle`; `disabled` quando offline.
- Android: tráfego HTTP/WS sem TLS na LAN exige liberar *cleartext* (via `expo-build-properties`) — precisa de *development build*/APK, não funciona no Expo Go em todos os casos; validar no spike S2.
- Tela sempre ligada (`expo-keep-awake`), modo imersivo (ambos pendentes) e orientação travada em **paisagem**.
- Vibração pela API `Vibration` do React Native, que funciona no Expo Go sem dependência extra.
- Orçamento de performance: grade com componentes memoizados, animações só com Reanimated (`transform`/`opacity`), **sem blur e sem sombras pesadas**.

## 8. Segurança

### 8.1 Ameaças e controles

| Ameaça | Controle |
|---|---|
| Alguém na mesma rede aciona o PC | Pareamento por QR (código único, 128 bits, expira em 2 min, uso único) + token por dispositivo (256 bits). Sem token válido, o WebSocket é recusado. |
| Token roubado | Revogação imediata na web; token guardado só como hash no servidor e em SecureStore no celular. |
| Celular comprometido tenta executar algo arbitrário | O cliente só envia `buttonId`; a ação vem do banco e é validada de novo antes de executar. |
| Admin acessado por outro dispositivo | PIN (hash scrypt); após 5 erros, espera de 30 s que dobra até 15 min; cookie HttpOnly + SameSite=Strict; criar o PIN só via loopback. PIN esquecido: `pnpm reset:pin`, que exige acesso ao PC. |
| Site malicioso aberto no navegador do PC | `Host` precisa ser `localhost` ou um IP da rede local (barra *DNS rebinding*) e `Origin`, quando vem, precisa ser o mesmo endereço (barra CSRF). Vale para HTTP e WebSocket. |
| Injeção de comandos | Catálogo fechado de ações; `spawn` com array de argumentos e `shell: false`; **nenhuma** string de shell; `open_app` sem argumentos; URLs só http/https; protocolos só em allowlist; `.bat/.cmd/.ps1` não aceitos. |
| Upload malicioso | Limite de tamanho, validação de magic bytes, reencode no cliente, arquivos servidos como imagem com `Content-Type` fixo e `nosniff`. |
| Exposição fora da LAN | Middleware aceita só loopback e faixas privadas (10/8, 172.16/12, 192.168/16); regra de firewall do Windows só no perfil **Privado**. |
| Vazamento em logs | Redaction de `authorization`, cookies e tokens; tokens nunca em URL. |
| Força bruta no pareamento/PIN | Rate limit por IP + código de uso único. |
| Dependências | `pnpm audit` no CI, versões fixas por lockfile, justificar cada dependência nova. |

### 8.2 Limitações assumidas no MVP
HTTP/WebSocket **sem TLS** na LAN: alguém capaz de espionar o tráfego do Wi-Fi poderia ver o token. Aceitável para rede doméstica confiável; **não usar em Wi-Fi público**. Evolução: TLS com certificado autoassinado e *pinning* do fingerprint enviado no QR (ADR-008).

### 8.3 Pareamento

A central web mostra o QR. O terminal do servidor também mostra um (Enter gera outro): quem vê o terminal já controla o PC, então isso não abre acesso novo. O código aparece só dentro do QR, nunca como texto.

```mermaid
sequenceDiagram
  participant W as Web (admin)
  participant S as Server
  participant M as Mobile
  W->>S: POST /pairing (sessão admin)
  S-->>W: {qrPayload, host, port, expiresAt}
  W->>W: Exibe QR tapdeck://pair?host&port&code&v=1
  M->>M: Escaneia o QR
  M->>S: POST /pairing/claim {code, deviceName}
  S->>S: Valida hash, expiração e uso único
  S-->>M: {deviceId, token} (mostrado uma única vez)
  M->>S: WS handshake {token, protocolVersion}
  S-->>M: server:hello + layout
```

## 9. Execução, configuração e operação

- **Desenvolvimento:** `pnpm dev:server` (Windows nativo, ou com `FakePlatformAdapter` em qualquer SO), `pnpm dev:web`, `pnpm dev:mobile`.
- **Dados:** `%APPDATA%\Tapdeck\tapdeck.db`. Com o servidor parado, copiar a pasta é um backup completo.
- **Configuração:** variáveis `TAPDECK_PORT` (padrão 3737), `TAPDECK_DATA_DIR`, `TAPDECK_ADAPTER=windows|fake`, `TAPDECK_HOST` (IP que vai no QR; sem ele, é detectado, ignorando redes virtuais).
- **Rede:** `scripts/windows-firewall.ps1` cria a regra de entrada para a porta no perfil Privado. Roteador com "isolamento de clientes" bloqueia o celular.
- **Uso diário (MVP):** `pnpm start:server` compila tudo e abre o servidor na sessão do usuário, com a central em `http://localhost:3737`. Bandeja + início automático ficam no pós-MVP.
- **Observabilidade:** logs estruturados (pino), `/api/health`, tela de Atividade.

## 10. Estratégia de testes

| Nível | Onde | Ferramenta | Foco |
|---|---|---|---|
| Unitário | shared, server (services, executors), web, mobile | Vitest (shared/web) · Jest (server) · jest-expo (mobile) | Schemas, regras, dispatcher com `FakePlatformAdapter`. |
| Contrato | shared | Vitest | Os 65 itens da biblioteca passam em `ActionSchema`; eventos WS e DTOs válidos. |
| Integração | server | supertest + socket.io-client + SQLite temporário | Auth, pareamento, CRUD, `button:press` ponta a ponta com adapter falso. |
| Componente | web / mobile | Testing Library / RNTL | Grade, inspetor, `DeckButton` (estados), offline. |
| E2E | web | Playwright (server real + adapter falso) | Setup → editar → parear → atividade. |
| E2E | mobile | Maestro (emulador/aparelho) | Pareamento → painel → toque → estado. |
| Manual | Windows real | Checklist em TASKS | Os 65 botões e as limitações conhecidas. |

## 11. ADRs (registro de decisões)

| ADR | Decisão | Status |
|---|---|---|
| 001 | Monorepo com pnpm workspaces (`apps/` + `packages/`) | Proposta |
| 002 | Server em NestJS (módulos, DI, familiaridade) | Aceita |
| 003 | SQLite com Drizzle + better-sqlite3 ([ADR-003](./adr/0003-sqlite-drizzle.md)) | Aceita |
| 004 | REST para CRUD + Socket.IO para tempo real e execução | Decidida |
| 005 | Server roda na sessão interativa do usuário (não como serviço); bandeja depois | Proposta |
| 006 | Cliente envia só `buttonId`; ações vêm do banco | Aceita |
| 007 | Pareamento por QR + token por dispositivo (PIN só para admin) | Aceita |
| 008 | HTTP/WS sem TLS na LAN no MVP; TLS com pinning depois | Proposta |
| 009 | `PlatformAdapter`; teclas por uma sessão persistente do PowerShell ([ADR-009](./adr/0009-teclas-no-windows.md)) | Aceita |
| 010 | Sincronização por `revision` + refetch do snapshot | Aceita |

## 12. Evolução prevista

Bandeja/instalador → TLS com pinning → edição no celular → sliders e integrações (OBS) → comando personalizado com allowlist → nuvem opcional → adapters para outros SOs.

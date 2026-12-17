# Tapdeck — Arquitetura

> **Versão:** 0.2 · **Data:** 2026-12-16
> **Relacionados:** [PRD](./PRD.md) · [DESIGN](./DESIGN.md) · [RULES](./RULES.md) · [TASKS](./TASKS.md) · [PUBLICAR](./PUBLICAR.md)

---

## 1. Visão geral

```mermaid
flowchart LR
  B["Navegador<br/>apps/web"] -->|HTTPS| C
  subgraph Online["Render"]
    C["apps/cloud<br/>NestJS · API e web"]
  end
  C --- T[("Turso<br/>SQLite")]
  subgraph PC["PC Windows de cada pessoa"]
    S["apps/server<br/>programa do PC"]
    L[("cópia do deck<br/>SQLite")]
    P["PlatformAdapter"]
    S --- L
    S --> P
  end
  S -->|"só saída · WSS<br/>'há novidade?'"| C
  M["Celular<br/>apps/mobile"] -->|"HTTPS<br/>login, lista de PCs"| C
  M ==>|"Wi-Fi local<br/>deck e toque"| S
```

Princípios:

1. **A nuvem guarda, o PC executa.** Conta, deck, celulares e PCs ficam na nuvem. O toque vai do celular direto ao PC, pelo Wi-Fi ([ADR-011](./adr/0011-contas-na-nuvem.md)).
2. **A nuvem não manda executar.** Não existe rota nem evento para isso. O único aviso que ela envia ao PC é "há novidade", sem dados.
3. **O cliente nunca diz o que executar**, só qual botão foi tocado (`buttonId`). O PC busca a ação na cópia dele.
4. **Cada dado tem um dono.** Toda consulta filtra pela conta de quem pede; um id de outra conta responde "não encontrado".
5. **Contratos únicos** em `packages/shared` (schemas zod), usados pelas quatro partes.
6. **Tudo que é Windows fica atrás de um `PlatformAdapter`**, testável com um adapter falso.
7. **Sem internet, o painel continua.** O PC tem a cópia do deck, e o celular, a última que viu.

## 2. Stack

| Camada | Escolha | Por quê | Status |
|---|---|---|---|
| Monorepo | **pnpm workspaces** (Turborepo só se o cache de build fizer falta) | Simples, rápido, sem camada extra. | Decidido |
| Linguagem | **TypeScript** estrito em tudo | Contratos compartilhados. | Decidido |
| Mobile | **Expo + React Native**, expo-router, Reanimated, expo-linear-gradient, expo-camera, `Vibration` (React Native), expo-secure-store, AsyncStorage, **Reicon** (`reicon-react-native`) | Já escolhido; Reanimated roda animações na thread de UI (importante no A10). | Decidido |
| Web | **React + Vite + Tailwind**, TanStack Router, TanStack Query, react-hook-form + zod, shadcn/ui, **Reicon** (`reicon-react`) | Query guarda os dados do servidor; o estado local do editor cabe no próprio React, sem Zustand. O arrastar usa o HTML nativo; o dnd-kit entra com o suporte a teclado. | Decidido |
| Nuvem e PC | **NestJS** (Node LTS) + `@nestjs/websockets` (Socket.IO) | Módulos, DI e testes; os dois programas seguem o mesmo desenho. | Decidido |
| Banco | **SQLite** com **Drizzle ORM**: Turso (`@libsql/client`) na nuvem, `better-sqlite3` no PC | Leve, o mesmo SQL nos dois lados ([ADR-003](./adr/0003-sqlite-drizzle.md), [ADR-012](./adr/0012-hospedagem-e-distribuicao.md)). | Decidido |
| Contas | Argon2id do próprio Node (`crypto.argon2`) e JWT com **jose** | Sem biblioteca nativa para a senha; `jose` é a referência para JWT. | Decidido |
| Hospedagem | **Render** (API e web), **Turso** (banco), **GitHub** (APK e programa do PC) | Grátis para este uso ([ADR-012](./adr/0012-hospedagem-e-distribuicao.md)). | Decidido |
| Tempo real | **Socket.IO** | Já escolhido; reconexão, acks e namespaces prontos. | Decidido |
| Validação | **zod** nas bordas (API, WS, formulários) | Um schema serve para runtime e tipos. | Decidido |
| Logs | Logger do Nest, sem dados pessoais nem segredos (`loggable`) | Suficiente para o porte; o pino fica para quando houver o que analisar. | Decidido |
| Testes | Vitest (shared, design-tokens, web), **Jest** (nuvem e PC: já vem no Nest e evita configurar decorators no Vitest), jest-expo + RNTL (mobile), supertest + socket.io-client (integração), Playwright (E2E web), Maestro (E2E mobile) | Veja §11. | Decidido |

> Versões: fixar pelo lockfile na criação do projeto (Node LTS atual, Expo SDK estável mais recente). Não copiar versões deste documento.

## 3. Estrutura do repositório

```
tapdeck/
├─ apps/
│  ├─ cloud/             # NestJS: contas, deck, celulares, PCs. Entrega a web
│  ├─ server/            # NestJS: programa do PC (roda no Windows)
│  ├─ web/               # Vite: central de configuração
│  └─ mobile/            # Expo: painel
├─ packages/
│  ├─ shared/            # schemas zod, tipos, protocolo, biblioteca (65), erros
│  ├─ server-common/     # o que a nuvem e o PC usam igual: segredos, limites, erros
│  ├─ design-tokens/     # cores, tipografia, espaçamento, motion (fonte única)
│  └─ config/            # tsconfig base
├─ docs/                 # PRD, ARCHITECTURE, DESIGN, RULES, TASKS, PUBLICAR, ADRs, spikes
├─ scripts/              # gerar APK, .zip e ícones; conferir a nuvem; firewall
├─ .github/workflows/    # ci.yml (cada PR) e release.yml (cada tag)
├─ render.yaml           # hospedagem da nuvem
└─ pnpm-workspace.yaml
```

### Dependências permitidas entre pacotes

```
apps/web      → shared, design-tokens
apps/mobile   → shared, design-tokens
apps/cloud    → shared, server-common
apps/server   → shared, server-common
server-common → shared
shared        → (nada interno; sem React, sem Nest)
design-tokens → (nada interno)
```
`apps/*` nunca importam outro `apps/*`. `packages/*` nunca importam `apps/*`.

## 4. Contratos compartilhados (`packages/shared`)

```
src/
├─ account.ts     # cadastro, login, senha, convites, sessão do celular
├─ cloud-links.ts # links da web com código e o QR de entrada
├─ pc-link.ts     # vínculo do PC, estado que ele copia, atividade que ele envia
├─ actions.ts     # ActionSchema (união discriminada)
├─ layout.ts      # Page, Button, Layout
├─ protocol.ts    # canais, eventos, ack e versão do protocolo
├─ api.ts         # entradas e respostas REST, interface TapdeckApi
├─ backup.ts      # arquivo de backup do deck
├─ library.ts · default-library.ts · default-layout.ts
├─ icon-registry.ts · keys.ts
└─ errors.ts      # códigos de erro estáveis
```

Modelo de ação (fechado; qualquer tipo novo exige schema + executor + teste). O schema real está em `actions.ts`:

| Tipo | Campo | Aceita |
|---|---|---|
| `media` | `command` | Volume, mudo, reproduzir, próxima, anterior, parar. |
| `system` | `command` | `lock`, `sleep`. |
| `hotkey` | `keys` | De 1 a 5 teclas da lista fechada em `keys.ts`. |
| `open_app` | `target` | Um `.exe` ou `.lnk` local, um app da Store ou `ms-settings:`. **Sem argumentos** e sem caminho de rede. |
| `open_url` | `url` | Só `http` e `https`. |

`open_app` não aceita argumentos para não virar um "executar comando" disfarçado. Caminhos de rede (`\\servidor\x.exe`) são recusados porque o deck é editável pela internet: eles abririam um programa de outra máquina.

## 5. Nuvem (`apps/cloud`)

### 5.1 Módulos

```
src/
├─ access/            # AccessGuard: quem entra em cada rota
├─ accounts/          # cadastro, login, sessões, senha, limites
├─ invites/           # convites (só o administrador)
├─ layout/ · library/ # deck e biblioteca da conta
├─ pcs/ · pc-sync/    # PCs, vínculo e o que cada PC copia
├─ devices/           # celulares e QR de entrada
├─ activity/          # toques contados pelos PCs, 30 dias
├─ mail/              # Apps Script em produção, terminal no desenvolvimento
├─ web/               # canal /web, cabeçalhos de segurança e a central compilada
├─ common/ · config/ · database/ · health/
└─ main.ts
```

Regras: controller fino → service → repositório. **Toda rota exige a sessão do navegador**, a não ser que diga outra coisa com `@Access(...)`: esquecer o decorador fecha a porta, nunca abre.

### 5.2 Modelo de dados (Turso)

O schema real está em `apps/cloud/src/database/schema.ts`; mudou, gere a migration com `pnpm --filter @tapdeck/cloud db:generate`. A nuvem a aplica ao iniciar.

| Tabela | O que guarda |
|---|---|
| `users` | Nome, e-mail, `password_hash` (Argon2id), papel (`admin` ou `member`) e `layout_revision`. |
| `invites` | Hash do código, quem criou, quem usou e validade (7 dias). |
| `sessions` | Hash do refresh atual e validade. `device_id` preenchido é um celular; vazio, um navegador. |
| `password_resets` | Hash do link de nova senha, um por conta, 1 hora. |
| `pcs` | Nome, `token_hash`, endereço na rede local, versão e última conexão. Até 10 por conta. |
| `devices` | Nome, `token_hash`, última conexão e `revoked_at`. Até 20 por conta. |
| `pages` · `buttons` | O deck. `action_json` é conferido com o `ActionSchema` ao gravar e, no PC, de novo antes de executar. |
| `library_items` · `library_favorites` | Itens padrão (sem dono, iguais para todos), personalizados e favoritos de cada conta. |
| `action_logs` | Aparelho, botão (com o nome na hora do toque), tipo, resultado e duração. 30 dias. |

Tudo o que é de uma conta tem `user_id`. Excluir a conta exclui o resto em cascata. Os códigos curtos (vínculo do PC e QR) ficam só na memória: valem minutos, e reiniciar a nuvem deve mesmo invalidá-los. Por isso ela roda em **uma instância**.

### 5.3 API REST (`/api`)

| Método e rota | Acesso | Descrição |
|---|---|---|
| `GET /health` | público | No ar, e o IP de quem pergunta (para conferir os proxies). |
| `POST /auth/signup` | público, com convite | Cria a conta com o deck inicial. A primeira usa o código da hospedagem e vira administrador. |
| `POST /auth/login` · `POST /auth/refresh` | público | Abre e renova a sessão do navegador (cookies). |
| `POST /auth/password/forgot` · `/reset` | público | Pede e usa o link de nova senha. |
| `POST /auth/mobile/login` · `/claim` · `/refresh` | público | Entra pelo celular com senha ou com o QR; renova. |
| `GET /auth/me` · `POST /auth/logout` | conta | Quem sou eu; sair. |
| `POST /auth/password` | web | Troca a senha e encerra as outras sessões. |
| `GET` · `POST /invites` · `DELETE /invites/:id` | administrador | Convites. |
| `GET /layout` · `POST /layout/import` | web | Deck com `revision`; importar um backup. |
| `/pages` · `/buttons` (criar, editar, mover, excluir) | web | Edição do deck. |
| `/library` (listar, criar, editar, excluir, favoritar) | web | Biblioteca; só os personalizados podem mudar. |
| `GET /devices` · `PATCH` · `DELETE /devices/:id` · `POST /devices/login-code` | web | Celulares: listar, renomear, revogar e gerar o QR. |
| `GET /pcs` | conta | Lista de PCs, com o endereço na rede. |
| `PATCH` · `DELETE /pcs/:id` · `POST /pcs/link/find` · `/approve` | web | Renomear, desvincular, conferir e aprovar um código. |
| `POST /pcs/link` · `/claim` | público | O programa do PC pede um código e busca o resultado. |
| `GET /activity` | web | Últimos toques, com cursor para paginar. |
| `GET /pc/state` · `POST /pc/activity` | PC | Copiar o deck e os celulares autorizados; contar os toques. |

Erros no formato `{ code, message, details? }`, com `code` estável (`errors.ts`). A lista completa de rotas e o acesso de cada uma são conferidos por `test/isolation.spec.ts`.

### 5.4 Tempo real (Socket.IO)

| Canal | Quem entra | Recebe | Envia |
|---|---|---|---|
| `/web` | navegador com sessão | `layout:changed`, `device:presence`, `pc:presence`, `activity:new`, `sync:changed` | nada |
| `/pc` | PC com token | `sync:changed`, sem dados | `pc:status` (endereço, versão) e `pc:devices` (celulares conectados) |

Cada conta tem a própria sala, e nenhum aviso sai para todas.

## 6. Programa do PC (`apps/server`)

```
src/
├─ cloud-link/        # vínculo, conexão de saída, cópia do deck, envio da atividade
├─ devices/           # confere o token do celular contra os hashes copiados
├─ layout/            # entrega a cópia do deck ao celular
├─ realtime/          # canal /device e o fluxo do toque
├─ actions/           # ActionDispatcher + executors
├─ platform/          # PlatformAdapter, WindowsPlatformAdapter, FakePlatformAdapter
├─ activity/          # toques que a nuvem ainda não recebeu
└─ common/ · config/ · database/ · health/
```

### 6.1 Com a nuvem

- **Vínculo:** ele pede um código (`ABCD-2345`, 10 min), abre a web e espera a aprovação. O token chega uma vez, por HTTPS, e fica no SQLite da pasta de dados do usuário.
- **Cópia:** ao conectar e a cada `sync:changed`, busca `GET /api/pc/state` e grava de uma vez. Avisos seguidos viram uma busca só.
- **Queda:** continua com a última cópia e tenta de novo com espera crescente. Os toques ficam guardados e são enviados depois, sem repetir.
- **Desvinculado:** apaga o token, a cópia e a fila, e derruba os celulares. Só a própria nuvem, recusando o token, provoca isso; uma falha de rede, não.

### 6.2 Com o celular

Escuta na porta 3737, só para a rede local: `GET /api/health`, `GET /api/layout` e o canal `/device`.

| Evento | Direção | Payload |
|---|---|---|
| `server:hello` | PC → celular | `{ pcId, serverName, protocolVersion, revision }`. O celular confere se chegou ao PC certo. |
| `layout:changed` | PC → celular | `{ revision }` (o celular busca `GET /api/layout`) |
| `toggles:changed` | PC → celular | `{ active }`: o que está ligado. O mudo é lido do Windows a cada segundo, enquanto há celular conectado; os atalhos (OBS, Discord, gravação) são contados a cada toque e começam desligados quando o programa abre |
| `button:press` | celular → PC | `{ requestId, buttonId }`, com **ack** `{ ok, errorCode?, durationMs }` |

Regras: `requestId` repetido em 10 s é ignorado; intervalo mínimo por botão (~150 ms); limite de pedidos por celular; versão incompatível é recusada com `PROTOCOL_MISMATCH`.

### 6.3 Fluxo de execução

```mermaid
sequenceDiagram
  participant M as Celular
  participant S as Programa do PC
  participant A as PlatformAdapter
  participant C as Nuvem
  M->>M: Animação local de toque (imediata)
  M->>S: button:press {requestId, buttonId} (Wi-Fi)
  S->>S: Token, limite, requestId
  S->>S: Busca o botão na cópia e valida a ação
  S->>A: execute(action)
  A-->>S: ok / erro
  S-->>M: ack {ok, errorCode?, durationMs}
  S-)C: atividade, sem o conteúdo da ação
```

### 6.4 PlatformAdapter e Windows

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
| Som mudo (só leitura) | Core Audio (`IAudioEndpointVolume::GetMute`), na mesma sessão do PowerShell que injeta as teclas. |
| Teclas de mídia e volume | Injeção das teclas virtuais `VK_VOLUME_UP/DOWN/MUTE`, `VK_MEDIA_PLAY_PAUSE/NEXT_TRACK/PREV_TRACK/STOP`. |
| Atalhos (hotkey) | Injeção de teclado (ver ADR-009). |
| Bloquear | `rundll32.exe user32.dll,LockWorkStation` |
| Suspender | `rundll32.exe powrprof.dll,SetSuspendState 0,1,0` (com hibernação ativa, hiberna) |
| Abrir app (`path`) | `spawn(path, [], { detached: true, stdio: 'ignore', shell: false })` + `unref()`. Só o nome (`chrome.exe`) é procurado no registro (*App Paths*) e depois nos atalhos do Menu Iniciar; um `.lnk` abre pelo `explorer.exe`. Sem resultado, o toque devolve `ACTION_FAILED`. |
| Abrir app (`uwp`) | `spawn('explorer.exe', ['shell:AppsFolder\\<AUMID>'])` |
| Abrir app (`protocol`) | `spawn('explorer.exe', ['ms-settings:'])` (só allowlist) |
| Abrir URL | `spawn('explorer.exe', [url])` (http/https apenas) |

Limitações conhecidas:
- **O programa deve rodar na sessão interativa do usuário.** Serviços do Windows rodam isolados (sessão 0) e não conseguem abrir janelas, bloquear a estação nem injetar teclas no desktop. Por isso **não** será um serviço (ADR-005).
- Janelas **elevadas** (administrador) ignoram teclas de um processo não elevado (UIPI).
- Volume absoluto (slider) exige a API de áudio do Windows; fica para o pós-MVP.
- Rodar o programa dentro do **WSL2** não funciona para controlar o Windows. Em desenvolvimento, use o Node no Windows nativo (ou o `FakePlatformAdapter` para trabalhar a UI).

## 7. Web (`apps/web`)

```
src/
├─ api/            # cliente HTTP, renovação da sessão, Socket.IO e queries
├─ state/          # sessão, useDeck(), mudanças otimistas, status da nuvem
├─ routes/         # públicas (entrar, cadastro, recuperar, nova-senha, baixar) e _app/ (exigem conta)
├─ components/
│  ├─ tapdeck/     # telas da conta, editor, grade, biblioteca, PCs, celulares...
│  └─ ui/          # shadcn/ui
├─ lib/            # regras puras: aparência, grade, ações, ícones
├─ i18n/           # textos pt-BR
└─ test/           # servidor falso em memória e testes
```
- Nada da conta fica guardado no navegador: a sessão está em cookies que a página não lê, e os dados vêm da nuvem pelo TanStack Query.
- Um pedido recusado por sessão vencida renova uma vez e repete. Várias abas juntas fazem uma renovação só.
- Os códigos dos links (convite, vínculo, nova senha) vão depois do `#`: o navegador não os envia ao servidor, e eles não ficam em logs.
- Mudança otimista (`state/use-optimistic-change.ts`): aparece na hora, vai à nuvem uma por vez e volta atrás se ela recusar. Texto digitado é salvo após 400 ms sem teclar. Vale a última gravação (*last write wins*).
- O editor só grava o que o contrato aceita: um campo inválido mostra o erro e o botão continua como estava.
- Imagens próprias (planejado): redimensionar para 256×256 (WebP) **no navegador** antes do envio; a nuvem valida o tipo real, o tamanho (≤ 1 MB) e salva por hash.
- Em produção, a própria nuvem entrega a web compilada; em desenvolvimento, o Vite encaminha `/api` e `/socket.io` para ela.

## 8. Mobile (`apps/mobile`)

```
app/                      # expo-router; _layout.tsx protege as rotas
├─ login.tsx · scan.tsx   # e-mail e senha, ou o QR da web
├─ computers.tsx          # escolher o PC (automático se houver um só)
├─ panel.tsx              # grade + pager
└─ settings.tsx           # preferências, trocar de PC, sair da conta
src/
├─ features/{login,computers,panel,settings}/
├─ core/                  # DeckService, cliente da nuvem, conexão com o PC, cofre e cache
├─ mocks/                 # serviço em memória, para mexer na UI sem PC nem internet
├─ components/ · i18n/
```
- As telas só conhecem a interface `DeckService` (`core/deck-service.ts`). `app/_layout.tsx` é o único ponto que escolhe a implementação: a real ou, com `EXPO_PUBLIC_TAPDECK_MOCK=1`, o mock.
- O endereço da nuvem é **compilado no app**. O QR traz só um código: um QR falso não consegue mandar o celular para outro servidor.
- Sessão e PC escolhido ficam no `expo-secure-store`; o último deck e as preferências, no AsyncStorage.
- Conexão com o PC: `connecting → connected → reconnecting → offline`, com espera crescente e limitada. Se o PC mudou de endereço, o app pergunta à nuvem.
- Offline, aparece o último deck, com os botões desativados.
- O APK libera HTTP comum (`expo-build-properties`) porque a conversa com o PC no Wi-Fi não tem TLS (ADR-008). Com a nuvem, é sempre HTTPS.
- Orientação travada em **paisagem**. Tela sempre ligada e modo imersivo estão pendentes.
- Orçamento de performance: grade com componentes memoizados, animações só com Reanimated (`transform`/`opacity`), **sem blur e sem sombras pesadas**.

## 9. Segurança

### 9.1 Contas e sessões

| Item | Regra |
|---|---|
| Senha | Argon2id, 19 MiB e 2 passadas. De 10 a 128 caracteres. Nunca guardada nem registrada. |
| Acesso | JWT de 10 minutos, só com o id da conta e da sessão. |
| Refresh | Aleatório, 256 bits, **troca a cada uso**; no banco, só o hash. Um refresh já usado que reaparece encerra a sessão, com tolerância de 30 s para abas em paralelo. |
| Validade sem uso | 30 dias no navegador, 90 no celular. |
| Navegador | Cookies `HttpOnly`, `Secure`, `SameSite=Strict`. |
| Celular | Tokens no `expo-secure-store`. |
| Trocar a senha | Encerra as outras sessões, no navegador e no celular. |
| Cadastro | Só com convite, de uso único. |

### 9.2 Ameaças e controles

| Ameaça | Controle |
|---|---|
| Uma pessoa mexer no que é de outra (IDOR) | `userId` obrigatório em toda consulta; um teste percorre **todas** as rotas com os ids de outra conta. No PC, só entram celulares da conta dele. |
| A nuvem mandar um PC executar | Não há rota nem evento. O PC ignora tudo o que não for `sync:changed`. |
| Nuvem invadida | Pode trocar botões, não executar. O PC valida a ação no catálogo fechado; alguém precisa tocar no celular. |
| Força bruta | Limites por IP, por e-mail e pelos dois juntos, com espera crescente após erros. |
| Descobrir quem tem conta | Mesma mensagem e mesmo tempo para e-mail inexistente, em login, cadastro e recuperação. |
| CSRF | `SameSite=Strict` e conferência de `Origin`, em HTTP e WebSocket. Sem CORS: web e API têm o mesmo endereço. |
| XSS | React escapa os textos; CSP só aceita scripts da própria web; nenhum script lê a sessão. |
| Injeção de SQL | Só Drizzle, com parâmetros. |
| Injeção de comandos | Catálogo fechado; `spawn` com lista de argumentos e `shell: false`; `open_app` sem argumentos e sem caminho de rede; URLs só http/https; `.bat/.cmd/.ps1` recusados. |
| Site malicioso no navegador do PC | O programa do PC confere `Host` (contra *DNS rebinding*) e `Origin`, e só aceita IPs da rede local. |
| Celular perdido | Revogar na web derruba a conexão e apaga a sessão. |
| Vazamento em logs | Sem cabeçalhos nem corpo de pedidos; `loggable` tira os valores das consultas do banco. Códigos e tokens nunca vão no caminho da URL. |
| Segredos no código | Nenhum. A nuvem não sobe em produção se faltar um. A chave do APK só existe no passo que assina. |
| Dependências | `pnpm audit` no CI, lockfile, e scripts de instalação só para pacotes autorizados. |

### 9.3 Limitações assumidas

- **Wi-Fi sem criptografia.** O toque e o token do celular viajam sem TLS na rede local (ADR-008). O token só serve para os PCs da conta, na mesma rede, e é revogável. Não use em Wi-Fi público.
- **Celular revogado com o PC sem internet** continua aceito até o PC voltar a falar com a nuvem.
- **Reiniciar a nuvem** zera os limites de tentativas. Um acesso encerrado há menos de 10 minutos pode valer até vencer.
- **E-mail não confirmado.** Como o cadastro exige convite, digitar o e-mail errado só impede a própria pessoa de recuperar a senha.

### 9.4 Vínculo do PC e entrada do celular

```mermaid
sequenceDiagram
  participant P as Programa do PC
  participant C as Nuvem
  participant W as Web (conta aberta)
  participant M as Celular
  P->>C: POST /pcs/link {name}
  C-->>P: {code, secret}
  P->>W: abre /vincular#codigo=ABCD-2345
  W->>C: aprova o código
  P->>C: POST /pcs/link/claim {secret}
  C-->>P: token do PC (uma vez)
  P->>C: canal /pc + GET /pc/state
  W->>C: POST /devices/login-code
  C-->>W: QR (2 min, uso único)
  M->>C: POST /auth/mobile/claim {code}
  C-->>M: sessão e token do aparelho
  C--)P: sync:changed (há um celular novo)
  M->>P: canal /device (Wi-Fi)
```

## 10. Execução, configuração e operação

- **Desenvolvimento:** `pnpm start:cloud`, `pnpm start:server` e `pnpm dev:mobile`; com recarga automática, `pnpm dev:cloud`, `pnpm dev:web` e `pnpm dev:server`. Nada precisa de configuração.
- **Produção:** [PUBLICAR](./PUBLICAR.md). As variáveis estão no `.env.example` de cada app. `pnpm check:cloud <endereço>` confere a nuvem publicada.
- **Dados:** na nuvem, Turso, com volta a qualquer ponto das últimas 24 h. No PC, `%APPDATA%\Tapdeck\tapdeck.db`, só a cópia: perder a pasta pede apenas vincular de novo.
- **Versões:** a web e a nuvem mudam juntas a cada merge. O APK e o programa do PC saem por tag. Contrato que muda sobe `PROTOCOL_VERSION` (celular e PC) ou `PC_PROTOCOL_VERSION` (PC e nuvem), e quem ficou para trás recebe o aviso de atualizar.
- **Observabilidade:** logs do Render, `/api/health` e "Últimas ações" na web.

## 11. Estratégia de testes

| Nível | Onde | Ferramenta | Foco |
|---|---|---|---|
| Unitário | todos os pacotes | Vitest (shared, server-common, web) · Jest (nuvem, PC) · jest-expo (mobile) | Schemas, hash, tokens, limites, dispatcher com `FakePlatformAdapter`. |
| Contrato | shared | Vitest | Os 65 itens da biblioteca passam em `ActionSchema`; eventos e entradas válidos. |
| Integração | nuvem | supertest + socket.io-client + banco temporário | Cadastro, login, refresh, logout, vínculo, deck. |
| Isolamento | nuvem, PC | idem | Todas as rotas com os ids de outra conta e sem login; celular de uma conta no PC de outra. |
| Integração | PC | idem, com uma nuvem falsa | Vínculo, cópia, queda, desvínculo, toque ponta a ponta com adapter falso. |
| Componente | web / mobile | Testing Library / RNTL | Telas, rotas protegidas, cache offline. |
| Manual | Windows e A10 | Checklist em TASKS | Ações reais, câmera e quadros perdidos. |

## 12. ADRs (registro de decisões)

| ADR | Decisão | Status |
|---|---|---|
| 001 | Monorepo com pnpm workspaces (`apps/` + `packages/`) | Aceita |
| 002 | NestJS (módulos, DI, familiaridade) | Aceita |
| 003 | SQLite com Drizzle + better-sqlite3 ([ADR-003](./adr/0003-sqlite-drizzle.md)) | Aceita; na nuvem, com Turso (ADR-012) |
| 004 | REST para CRUD + Socket.IO para tempo real e execução | Aceita |
| 005 | O programa do PC roda na sessão interativa do usuário (não como serviço); bandeja depois | Aceita |
| 006 | Cliente envia só `buttonId`; ações vêm do banco | Aceita |
| 007 | Pareamento por QR + token por dispositivo (PIN só para admin) | Substituída pela 011 |
| 008 | HTTP/WS sem TLS na LAN no MVP; TLS com pinning depois | Aceita |
| 009 | `PlatformAdapter`; teclas por uma sessão persistente do PowerShell ([ADR-009](./adr/0009-teclas-no-windows.md)) | Aceita |
| 010 | Sincronização por `revision` + nova busca do deck | Aceita |
| 011 | Contas na nuvem, ação no Wi-Fi ([ADR-011](./adr/0011-contas-na-nuvem.md)) | Aceita |
| 012 | Render, Turso, GitHub Releases ([ADR-012](./adr/0012-hospedagem-e-distribuicao.md)) | Aceita |

## 13. Evolução prevista

Bandeja e início com o Windows → atualização automática → TLS local com pinning → edição no celular → sliders e integrações (OBS) → comando personalizado com allowlist → toque pela internet → adapters para outros sistemas.

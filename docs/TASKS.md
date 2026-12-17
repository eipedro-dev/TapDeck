# Tapdeck — Tarefas (TASKS)

> **Versão:** 0.2 · **Data:** 2026-12-16
> **Relacionados:** [PRD](./PRD.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [DESIGN](./DESIGN.md) · [RULES](./RULES.md)

Legenda: `[ ]` pendente · `[x]` concluída · **P0** MVP obrigatório · **P1** MVP desejável · **P2** pós-MVP próximo.
Cada tarefa lista **critérios de aceite (CA)** e **testes (T)**. A *Definition of Done* global está em [RULES §13](./RULES.md).

---

## Como o trabalho está organizado

Você vai desenvolver **as interfaces primeiro e depois o server**, organizando por **funcionalidade**. Para isso funcionar sem retrabalho:

1. **Fase 0:** monorepo, contratos compartilhados e *spikes* de risco.
2. **Fase 1:** web e mobile completos contra uma `MockApi` (mesma interface `TapdeckApi` do server real).
3. **Fase 2:** server implementa os mesmos contratos.
4. **Fase 3:** troca dos mocks pela API real, offline e testes E2E.
5. **Fase 4:** qualidade, segurança e vitrine.
6. **Fase 5:** contas e distribuição, para os amigos usarem.

> As fases 1 a 3 descrevem o caminho até 16/12/2026, com a central no próprio PC. A Fase 5 substituiu partes delas; cada uma está marcada.

**Gate F1 → F2:** ao fim da Fase 1, os contratos de `packages/shared` entram em v1. Mudanças depois exigem atualizar `MockApi`, server e testes juntos.

> Recomendação: não pule os *spikes* (T0.7). Eles custam 1–2 dias e testam, no aparelho real, o que a UI com mocks não mostra (rede, câmera, performance, teclas no Windows).

---

## Fase 0 — Fundação

- [X] **T0.1 (P0) Monorepo pnpm** — `apps/{mobile,web,server}`, `packages/{shared,design-tokens,config}`, `docs/`, `scripts/`; `engines`/`.nvmrc`; `.npmrc` (usar `node-linker=hoisted` se o Metro exigir).
  - CA: `pnpm install` na raiz funciona; scripts `dev:web`, `dev:mobile`, `dev:server`, `lint`, `typecheck`, `test`, `build` existem.
- [X] **T0.2 (P0) Config compartilhada** — tsconfig base estrito, ESLint, Prettier, EditorConfig, hooks de commit (lint-staged + Conventional Commits).
  - CA: `pnpm lint` e `pnpm typecheck` passam em todos os pacotes.
- [X] **T0.3 (P0) `design-tokens`** — cores, tipografia, espaçamento, raios, motion e gradiente conforme DESIGN §12; export TS e CSS variables.
  - T: teste de snapshot dos tokens; web e mobile importam sem duplicar valores.
- [X] **T0.4 (P0) `shared` v0** — `ActionSchema`, `Page`, `Button`, `Layout`, eventos WS, erros, interface `TapdeckApi`, catálogo da biblioteca (24), `icon-registry` v0 (~150–250 nomes Reicon).
  - CA: os 24 itens da biblioteca validam em `ActionSchema`; todo ícone usado pela biblioteca está no `icon-registry`.
  - T: testes de contrato (schemas válidos/ inválidos, `open_url` só http/https, `open_app` sem argumentos, protocolo só allowlist).
- [X] **T0.5 (P0) CI (GitHub Actions)** — lint, typecheck, test, build, `pnpm audit`, cache do pnpm.
  - CA: PR com falha em qualquer etapa fica vermelho.
- [X] **T0.6 (P0) Scaffold dos 3 apps** — Vite (web), Expo (mobile), Nest (server), cada um com "hello" e 1 teste passando.
- [X] **T0.7 (P0) Spikes de risco** (descartáveis; resultado em `docs/spikes.md`):
  - [X] **S1 Windows:** em Node no Windows nativo, executar bloquear, tecla de volume, `Win+PrintScreen` e abrir Calculadora. Comparar biblioteca nativa de teclado (ex.: fork do nut.js) vs PowerShell/Win32. **Decidir ADR-009.** Testar também `Suspender` (hibernação) e `Win+Alt+R`.
  - [X] **S2 Rede:** celular (A10, *development build*) conecta por Socket.IO a um servidor trivial no PC na LAN, com HTTP sem TLS; medir latência ida e volta.
  - [X] **S3 QR:** `expo-camera` lê QR no A10 com rapidez aceitável.
  - [X] **S4 Performance:** grade 4×6 com ícones Reicon (`reicon-react-native`) e animação de toque (Reanimated) a ~60 fps no A10; confirmar dependências do pacote de ícones.
  - CA: relatório curto com decisão e números; riscos novos entram no PRD §11.

---

## Fase 1 — Interfaces (com `MockApi`)

`MockApi` mantém dados em memória (e persiste localmente para a demo), simula latência, falhas e mudanças de conexão. Mesma interface do server real.

### 1A. Web (central de configuração)

- [ ] **T1.1 (P0) Shell da web** — roteamento, layout, tema escuro, fontes (Jost/JetBrains Mono), navegação, estados de carregando/vazio/erro, textos em catálogo i18n.
  - Feito: tudo, menos os textos das telas que vieram do protótipo, que ainda estão no JSX. Os textos novos já nascem em `src/i18n/`.
  - T: componente (navegação), snapshot de tokens aplicados.
- [X] **T1.2 (P0) Setup/Login por PIN** (RF-W01, RF-W02) — com bloqueio progressivo. *Substituída pela T5.4: o PIN saiu.*
  - CA: PIN fraco rejeitado; erros claros.
- [X] **T1.3 (P0) Editor: grade** (RF-W04) — renderizar página, selecionar célula, estados `selected`/`empty`.
- [ ] **T1.4 (P0) Drag and drop (dnd-kit)** — mover, trocar e remover botões; arrastar da biblioteca; **sensor de teclado**.
  - Feito: mover, trocar, remover e arrastar da biblioteca, com o arrastar nativo do HTML. Falta: o uso só com teclado, que traz o dnd-kit.
  - CA: operações atualizam a ordem sem perder botões; funciona só com teclado.
  - T: componente + E2E (Playwright).
- [ ] **T1.5 (P0) Inspetor de botão** (RF-W05, RF-W07) — rótulo, ícone (Reicon, a partir do registro curado; teste de paridade web/mobile), upload de imagem (redimensiona para 256×256 WebP, ≤ 1 MB), cor (swatches do DS + HEX), formulário de ação por tipo com zod.
  - Feito: nome, ícones e logotipos, cor, cor do nome e um campo próprio por tipo de ação, com gravação de atalho. Falta: upload de imagem (com a T2.5).
  - CA: cor do rótulo automática por luminância; erros de validação por campo.
- [ ] **T1.6 (P0) Páginas** (RF-W03) — criar, renomear, reordenar, excluir; grade mínima 2×3, máxima 8×12 (P-06); aviso ao reduzir grade com botões.
  - Feito: criar, renomear, reordenar, duplicar e excluir. Falta: escolher o tamanho da grade; toda página nova é 4×3.
- [X] **T1.7 (P0) Biblioteca** (RF-W06) — 65 botões por categoria, busca, favoritos, personalizados, adicionar; modelos "Abrir aplicativo" e "Abrir site" pedem parâmetros.
- [X] **T1.8 (P0) Dispositivos** (RF-W08) — QR com contagem regressiva de 2 min, lista com status, renomear, revogar com confirmação.
- [ ] **T1.9 (P1) Atividade** (RF-W09) — KPIs e tabela paginada.
  - Feito: "Últimas ações" na Visão geral, ao vivo. Falta: a tela própria com KPIs e paginação; a API já pagina.
- [X] **T1.10 (P1) Prévia do celular** (RF-W10) e **"Testar agora"** (RF-W11). *"Testar agora" saiu na T5.4: a nuvem não manda executar.*
- [ ] **T1.11 (P0) Testes da web** — componentes (Vitest + Testing Library) e E2E Playwright dos fluxos: cadastro → criar página → adicionar da biblioteca → editar → conectar o celular.
  - Feito: 116 testes de componente, com cobertura de 90% das linhas. Falta: Playwright. O fluxo foi conferido no Chrome com o servidor real.
  - CA: cobertura ≥ 70%.

### 1B. Mobile (painel)

- [ ] **T1.12 (P0) Shell do mobile** — expo-router, fontes, tokens, tema escuro, barra de status e modo imersivo, paisagem.
  - Feito: rotas, fontes, tokens, tema escuro, barra de status oculta e paisagem travada. Falta: modo imersivo (ocultar a barra de navegação do Android).
- [X] **T1.13 (P0) Pareamento** (RF-M01) — permissão de câmera, leitura de QR, estados de erro (QR inválido, expirado, sem servidor).
  - *Substituída pela T5.6: o QR agora entra na conta.* A leitura foi conferida no A10. O Maestro ficou na T3.5.
  - T: componente com scanner simulado; Maestro com `MockApi`.
- [X] **T1.14 (P0) Painel** (RF-M02, RF-M03) — grade com ícone/imagem/cor/rótulo, pager de páginas, indicador de página com gradiente.
- [ ] **T1.15 (P0) `DeckButton` e estados** (RF-M04, RF-M05, RF-M09) — `idle`, `pressed`, `executing`, `success`, `error`, `disabled`; animações com Reanimated; vibração opcional.
  - Feito: `idle`, `pressed`, `disabled`, vibração opcional e "reduzir movimento", com testes. Falta: `executing`, `success`, `error` e a medição no A10.
  - CA: feedback visual < 100 ms; 60 fps no A10 (medido); respeita "reduzir movimento".
  - T: RNTL para cada estado.
- [X] **T1.16 (P0) Status de conexão** (RF-M06) — pílula (*conectado / reconectando / offline*) com texto + ícone, alimentada por máquina de estados simulada.
  - Fora desta entrega: o ponto laranja pulsando em *Reconectando…* (DESIGN §7.2); hoje ele é fixo.
- [ ] **T1.17 (P1) Configurações** (RF-M10, RF-M11) — vibração, manter tela ligada, trocar de PC e sair da conta.
  - Feito: vibração, indicador de status (salvos no aparelho), trocar de PC e sair da conta. Falta: manter a tela ligada (RF-M10).
- [X] **T1.18 (P0) Cache de layout e offline** (RF-M07) — último deck no AsyncStorage; botões desabilitados offline.
  - As imagens próprias entram no cache junto com a T2.5.
  - T: unitário (cache/invalidez por revisão) + RNTL (offline não dispara execução).
- [ ] **T1.19 (P0) Testes do mobile** — RNTL e fluxo Maestro: entrar (mock) → painel → toque → sucesso/erro → offline.
  - Feito: RNTL das três telas e da navegação, com cobertura acima de 70%. Falta: Maestro e os estados de sucesso/erro.
  - CA: cobertura ≥ 70%.

**Gate F1 → F2:** revisar contratos, congelar `shared` v1, registrar ADRs pendentes.

---

## Fase 2 — Server

- [ ] **T2.1 (P0) Núcleo Nest** — config (`TAPDECK_*`), pino com redaction, `/health`, pipe de validação zod, filtro de erros `{code, message}`.
  - Feito: config, `/health`, validação e filtro de erros. Falta: pino com redaction (hoje é o logger do Nest, e nenhum segredo é registrado).
- [X] **T2.2 (P0) Banco** (RF-S01) — Drizzle + better-sqlite3, migrations iniciais (ARCHITECTURE §5.2, na versão da época), WAL e FK ligados, seed da biblioteca, repositórios.
  - T: integração com SQLite temporário.
- [X] **T2.3 (P0) Auth admin** (RF-W01/02, *substituída pela T5.2*) — `POST /setup/pin` só em loopback e só uma vez; login com scrypt; sessão em cookie HttpOnly/SameSite=Strict; bloqueio progressivo.
  - T: setup recusado fora do loopback; força bruta bloqueada.
- [X] **T2.4 (P0) API de layout** — CRUD de páginas e botões, mover/reordenar, `layout_revision`, validação de `action_json` com `ActionSchema`.
  - T: integração (CRUD, revisão sobe, ação inválida rejeitada).
- [ ] **T2.5 (P0) Assets** — upload multipart, valida magic bytes e tamanho, guarda por sha256, entrega com cache e `nosniff`.
- [X] **T2.6 (P0) Pareamento e dispositivos** (RF-W08, RF-S04, *substituída pela T5.3*) — sessão de pareamento (128 bits, 2 min, uso único), claim com rate limit, token 256 bits guardado como SHA-256, listar/renomear/revogar.
  - T: código expirado/reusado falha; token revogado perde acesso na hora.
- [X] **T2.7 (P0) Tempo real** — namespaces `/device` e `/admin`; handshake com token + `protocolVersion`; `layout:changed`; presença; `button:press` com ack, idempotência por `requestId`, cooldown e rate limit.
  - T: integração com `socket.io-client` (auth inválida, reuso de `requestId`, versão incompatível).
- [ ] **T2.8 (P0) `PlatformAdapter` e executores** (RF-S03) — interface, `FakePlatformAdapter`, `WindowsPlatformAdapter` (conforme resultado do S1), executores `media`, `system`, `hotkey`, `open_app`, `open_url`; `ActionDispatcher` único.
  - Feito: todo o código e os testes. No Windows real, só volume +/− foi conferido. Falta: conferir as outras ações (T3.6).
  - CA: nenhuma string de shell; `spawn` com array e `shell: false`.
  - T: unitário com Fake para as ações da biblioteca; testes negativos (URL `file:`, protocolo fora da allowlist, `.bat`).
- [X] **T2.9 (P0) Rede** (RF-S07, RF-S08) — middleware de IP privado/loopback, listagem de interfaces para o QR, servir o build da web, `scripts/windows-firewall.ps1` (perfil Privado).
  - Também confere `Host` e `Origin`, contra sites maliciosos abertos no navegador do PC (ARCHITECTURE §9.2).
  - T: IP público recusado; interface escolhida aparece no QR.
- [X] **T2.10 (P1) Atividade** (RF-S06) — `action_logs` + `GET /activity` + `activity:new`; retenção de 30 dias.
- [X] **T2.11 (P0) Qualidade do server** — testes de integração de ponta a ponta com adapter falso; cobertura ≥ 85%.

---

## Fase 3 — Integração

- [X] **T3.1 (P0) Clientes reais** — `HttpApi` e cliente Socket.IO implementando `TapdeckApi`. A web não tem modo simulado: o servidor falso em memória (`src/test/fake-api.ts`) serve só aos testes.
- [X] **T3.2 (P0) Web ↔ server real** — setup/login, editor, biblioteca, dispositivos, atividade.
- [ ] **T3.3 (P0) Mobile ↔ server real** — pareamento por QR, `button:press` com ack e estados, layout em tempo real (RF-M08).
  - Feito: pareamento, toque com ack (testado no A10) e layout em tempo real. Falta: estados do botão (T1.15) e conferir a atualização ao vivo no A10.
- [ ] **T3.4 (P0) Reconexão e offline** — backoff com jitter, retomada, estados corretos, cache consistente com `revision`.
  - Feito: backoff com jitter, retomada, cache e o PC que volta em outro endereço. Falta: o cenário "PC reinicia" automatizado com o programa de verdade; ele foi conferido à mão, com o app no navegador.
  - T: cenário "PC reinicia" automatizado com server de teste.
- [ ] **T3.5 (P0) E2E completo** — Playwright (web + server real + adapter falso) e Maestro (mobile contra server de teste): entrar → editar na web → ver no celular → tocar → ver na Atividade.
- [ ] **T3.6 (P0) Checklist manual no Windows real** — `docs/manual-test-checklist.md` com os 65 botões, janela elevada, hibernação, Game Bar, firewall.
  - CA: todos marcados ou com limitação documentada.

---

## Fase 4 — Qualidade, segurança e vitrine

- [X] **T4.1 (P0) Revisão de segurança** — feita na T5.8, sobre a arquitetura nova.
- [ ] **T4.2 (P0) Performance no A10** — medir RNF-01 a RNF-04; registrar números e otimizar o que falhar.
- [ ] **T4.3 (P1) Acessibilidade** — axe na web; rótulos acessíveis e alvos de toque no mobile.
- [ ] **T4.4 (P0) README de vitrine** — o que é, GIF/vídeo, quick start, diagrama, decisões (ADRs), limitações.
- [ ] **T4.5 (P0) Scripts e troubleshooting** — `scripts/start.ps1`, firewall, guia para Wi-Fi com isolamento de clientes e perfil de rede Público.
- [ ] **T4.6 (P1) Primeira versão publicada** — tag, APK e programa do PC (T5.7), vídeo demo.
- [ ] **T4.7 (P1) Logo e identidade** — (DESIGN §6.1) aplicar ícone adaptativo/monocromático, splash, favicon e símbolo no cabeçalho.
  - Feito: ícone do app, splash, favicon e símbolo da web, todos a partir de `favicon.svg`. Falta: conferir o ícone na tela inicial do A10.

---

## Fase 5 — Contas e distribuição

Objetivo: cada amigo cria a conta, instala o programa no PC e o app no celular e usa o próprio deck, sem um enxergar o outro. Decisões em [ADR-011](./adr/0011-contas-na-nuvem.md) e [ADR-012](./adr/0012-hospedagem-e-distribuicao.md).

- [X] **T5.1 (P0) Contratos e `server-common`** — contas, vínculo do PC, sessão do celular; código de segurança comum à nuvem e ao PC; `AppTarget` recusa caminhos de rede.
- [X] **T5.2 (P0) Contas na nuvem** (RF-C01 a RF-C04) — cadastro com convite, login, refresh rotativo, logout, recuperar e trocar senha, limites de tentativas.
  - T: hash, JWT vencido ou alterado, refresh reutilizado, convite usado ou vencido, força bruta, e-mail inexistente.
- [X] **T5.3 (P0) Deck, biblioteca, PCs, celulares e atividade por conta** (RF-C05, RF-C06).
  - CA: uma conta nunca lê nem muda nada de outra.
  - T: todas as rotas com ids de outra conta e todas sem login (`apps/cloud/test/isolation.spec.ts`).
- [X] **T5.4 (P0) Web online** — entrar, cadastro, recuperar, nova senha, vincular, baixar, convites, importar backup. Saem o PIN e "Testar agora".
- [X] **T5.5 (P0) Programa do PC** — vínculo por código, conexão só de saída, cópia do deck, toques guardados durante quedas. Saem a central local e o pareamento antigo.
  - T: nuvem fora do ar, PC desvinculado, celular de outra conta recusado, celular revogado cai na hora.
- [X] **T5.6 (P0) Celular** — login com QR ou senha, escolha do PC, sessão persistente, último deck offline, sair da conta. Conferido no A10 pelo Expo Go.
- [X] **T5.7 (P0) Distribuição** (RF-C07) — `release.yml` gera o APK assinado e o `.zip` do PC a cada tag; `render.yaml`; `pnpm check:cloud`; [PUBLICAR](./PUBLICAR.md).
- [X] **T5.8 (P0) Revisão de segurança** — OWASP básico, `pnpm audit`, segredos no histórico do Git. Resultado em ARCHITECTURE §9.
- [ ] **T5.9 (P0) Publicar** — seguir o PUBLICAR, conferir com `pnpm check:cloud` e instalar a primeira versão no A10.
  - CA: um amigo cria a conta, baixa o app e o programa, vincula o PC e executa uma ação.
- [ ] **T5.10 (P0) Medir no APK** — quadros perdidos no A10 com a versão final (limite de 7%).

---

## Backlog pós-MVP

- [ ] **P2** App de bandeja + início com o Windows (Electron ou Tauri); instalador; atualização automática do programa do PC.
- [ ] **P2** TLS na rede local, com certificado autoassinado e *pinning*.
- [ ] **P2** Edição de botões no celular.
- [ ] **P2** Desfazer e refazer na edição do deck.
- [ ] Confirmação de e-mail; entrar com o Google; excluir a própria conta pela web.
- [ ] Decks diferentes por PC; toque pela internet.
- [ ] Ação "Inserir texto": exige um tipo novo no catálogo fechado (PRD §3).
- [ ] Volume absoluto/slider; integração OBS (WebSocket); integração com players de mídia.
- [ ] Pastas/subpáginas; macros de múltiplos passos; Desligar/Reiniciar com confirmação.
- [ ] Comando personalizado com allowlist e confirmação.
- [ ] Ícones dos apps instalados; perfis por aplicativo em foco.
- [ ] Versão em inglês (docs e UI).
- [ ] Adapters macOS/Linux.

---

## Premissas a confirmar

- **P-01 (decidida)** Grade de uma página nova: 4 colunas × 3 linhas, a mesma do celular.
- **P-02** Mobile sem edição de botões no MVP.
- **P-03 (validada)** NestJS, Drizzle + better-sqlite3 e pnpm workspaces.
- **P-04** Código/commits/testes em inglês; docs e UI em português.
- **P-05** Programa do PC na sessão do usuário (não serviço).
- **P-06** Grade máxima 8×12.
- Itens do DESIGN §13 (superfícies, verde de sucesso, gradiente). Logo: a cargo do Pedro. Ícones: Reicon (registro curado a definir).

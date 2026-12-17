# Tapdeck — Regras do Projeto (RULES)

> **Versão:** 0.2 · **Data:** 2026-12-16
> **Para quem:** desenvolvedor humano **e** assistentes de IA (Claude Code, Cursor etc.).
> **Relacionados:** [PRD](./PRD.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [DESIGN](./DESIGN.md) · [TASKS](./TASKS.md)

Palavras-chave: **DEVE** (obrigatório), **NÃO DEVE** (proibido), **DEVERIA** (recomendado; exceções justificadas no PR).

---

## 0. Regras inegociáveis

1. O cliente (mobile/web) **nunca** envia comando, caminho ou atalho para execução. Só o `buttonId`; a ação vem do banco. **A nuvem nunca manda um PC executar**: não existe, e não pode passar a existir, rota ou evento para isso.
2. **Nunca** usar `exec`, `execSync`, `shell: true` ou strings de comando. Somente `spawn`/`execFile` com array de argumentos e `shell: false`.
3. Toda entrada externa (REST, WebSocket, formulários, QR, arquivos) é validada com **zod** nas bordas.
4. Segredos, tokens, senhas e cookies **nunca** aparecem em logs, URLs, commits, testes ou prints.
5. Contratos (tipos de ação, DTOs, eventos) vivem **somente** em `packages/shared`.
6. Código específico do Windows vive **somente** em `apps/server/src/platform/`.
7. O programa do PC roda no **Windows nativo**, na sessão do usuário (não como serviço, não no WSL).
8. Nada de cores, fontes ou espaçamentos "soltos": usar `packages/design-tokens`.
9. Toda mudança de comportamento vem **com teste**.
10. A branch `master` está sempre verde (lint, typecheck, testes, build): é ela que vai para o ar.
11. Todo dado de uma conta é lido e gravado com o `userId` de quem pede. Um id de outra conta responde `NOT_FOUND`.

## 1. Para assistentes de IA

**Antes de escrever código:**
1. Ler `PRD.md` → `ARCHITECTURE.md` → `RULES.md` → `DESIGN.md` (se tocar em UI) → a tarefa em `TASKS.md`.
2. Trabalhar **uma tarefa por vez**, dentro do escopo dela. Não adicionar funcionalidades fora do PRD.
3. Se algo estiver ambíguo ou em conflito entre documentos, **perguntar** em vez de assumir.

**Ao codificar:**
- Mudanças pequenas e revisáveis; nada de refatorações não pedidas.
- Não adicionar dependência sem justificar no PR (necessidade, tamanho, manutenção, licença).
- Não editar lockfile na mão; não rodar comandos destrutivos (`rm -rf`, `git reset --hard`, `git push --force`) sem pedido explícito.
- Não inventar APIs de bibliotecas: conferir a documentação/tipos instalados.
- Se alterar um contrato em `shared`, atualizar no mesmo PR: nuvem, programa do PC, celular, web, testes de contrato e docs.
- Não "resolver" teste falhando removendo/enfraquecendo o teste.

**Ao terminar**, entregar: resumo do que mudou, arquivos tocados, como testar e o que ficou pendente. Rodar antes: `pnpm lint && pnpm typecheck && pnpm test`.

## 2. Estrutura e fronteiras

- Layout do repositório e dependências permitidas: ver ARCHITECTURE §3.
- `apps/*` não importam outros `apps/*`. `packages/shared` não importa React, Nest nem Node-specific. O que a nuvem e o PC usam igual fica em `packages/server-common`.
- Organização **por funcionalidade** (`features/<nome>`), não por tipo técnico.
- Arquivos com mais de ~300 linhas ou componentes com mais de ~150 linhas devem ser divididos.
- Sem *barrel files* profundos; um `index.ts` por pacote/feature é suficiente.

## 3. TypeScript

- `strict: true`, `noUncheckedIndexedAccess: true`. **Proibido** `any` (usar `unknown` + validação) e `@ts-ignore` (use `@ts-expect-error` com motivo).
- Tipos derivados dos schemas zod (`z.infer`), sem duplicar.
- Preferir `type` para uniões e `interface` para contratos de classes/adapters.
- Funções puras e pequenas; efeitos colaterais nas bordas.
- Erros: lançar erros tipados com `code` estável (ver `errors.ts`); nunca engolir exceção silenciosamente.

## 4. Convenções de nomes

| Item | Convenção | Exemplo |
|---|---|---|
| Arquivos e pastas | `kebab-case` | `deck-button.tsx`, `action-dispatcher.ts` |
| Componentes React | `PascalCase` | `DeckButton` |
| Hooks | `useX` | `useConnectionStatus` |
| Constantes | `UPPER_SNAKE_CASE` | `PC_LINK_TTL_MS` |
| Eventos WS | `dominio:acao` | `button:press`, `layout:changed` |
| Rotas REST | substantivos no plural | `/api/pages`, `/api/pcs` |
| Códigos de erro | `UPPER_SNAKE_CASE` | `PAIRING_EXPIRED` |
| Branches | `tipo/descricao-curta` | `feat/editor-drag-drop` |

Idioma: **código, commits, nomes e testes em inglês**; **documentação e textos da UI em português (pt-BR)**. Textos da UI ficam em catálogo (`i18n/`), nunca espalhados no JSX, para facilitar a versão em inglês.

## 5. Frontend (web e mobile)

- Componentes **finos**: apresentação + props. Lógica em hooks/serviços; estado do servidor em TanStack Query (web) ou serviços do `core/` (mobile).
- Estilos usam **tokens** (`design-tokens`): sem hex, sem `px` mágicos, sem fonte hardcoded.
- Tipografia: **Jost** em toda a interface. **JetBrains Mono apenas para conteúdo de código** (IPs, IDs, códigos de vínculo, logs, atalhos exibidos como dado). **Proibido** usar mono como estilo de rótulo.
- Somente tema escuro.
- Estados obrigatórios em toda tela de dados: carregando, vazio, erro, offline (quando aplicável).
- Acessibilidade: alvo de toque ≥ 48 dp; rótulos acessíveis (`accessibilityLabel`/`aria-label`); foco visível na web; respeitar "reduzir movimento"; status nunca só por cor.
- Mobile: animações **somente** com Reanimated e propriedades `transform`/`opacity`; **sem blur e sem sombras pesadas**; listas/grades memoizadas. Medir no Galaxy A10 antes de adicionar efeitos.
- Web: drag and drop com dnd-kit **com sensor de teclado**; formulários com react-hook-form + zod.
- Sem `localStorage` para dados sensíveis na web: a sessão fica em cookies `HttpOnly`. Tokens do mobile somente em `expo-secure-store`.

## 6. Backend (nuvem e programa do PC)

- NestJS: **controller fino → service → repositório**. Gateways só orquestram; regra de negócio fica em services.
- DTOs = schemas de `shared`, aplicados por pipe de validação global.
- Banco: apenas Drizzle; consultas parametrizadas; alterações de schema **somente por migration**; chaves estrangeiras ligadas.
- Executores: um por tipo de ação; revalidam a ação, chamam o `PlatformAdapter` e convertem falhas em `ACTION_FAILED`.
- Executar ações **sempre** via `ActionDispatcher`; nenhum outro lugar chama o adapter.
- Nuvem: toda rota exige a sessão do navegador. Outro acesso se declara com `@Access(...)`; `public` precisa de justificativa em comentário e de limite de tentativas. Rota nova entra em `test/isolation.spec.ts`, que falha enquanto ela não estiver lá.
- PC: toda rota e o canal `/device` exigem o token de um celular da conta (`DeviceGuard`).
- Limite de tentativas em login, cadastro, recuperação, códigos e `button:press`. No PC, filtro de rede local em todas as rotas.
- Login, cadastro e recuperação respondem igual, e no mesmo tempo, exista ou não a conta.
- Comparações de segredo com `timingSafeEqual`; senha com Argon2id; tokens e códigos guardados só como SHA-256.
- Erro vai para o log com `loggable(error)`: a mensagem do Drizzle traz os valores da consulta. Nunca logar corpo de requisições.
- Variável nova: no schema de `config.ts`, no `.env.example`, no README do app e, se for da hospedagem, no `render.yaml` e no [PUBLICAR](./PUBLICAR.md).

## 7. Segurança (checklist de PR)

- [ ] Nova entrada externa validada com zod?
- [ ] Nenhum caminho novo para executar string de shell?
- [ ] Rota nova tem o acesso certo, limite de tentativas e filtro por `userId`, e está no teste de isolamento?
- [ ] Nenhum segredo em log/URL/teste/commit?
- [ ] Novo tipo de ação tem schema, executor, teste e revisão de risco?
- [ ] Dependência nova justificada e auditada?

## 8. Contratos e versionamento

- Mudou a conversa celular ↔ PC? Incrementar `PROTOCOL_VERSION`. PC ↔ nuvem? `PC_PROTOCOL_VERSION`. Os programas instalados não se atualizam sozinhos: a versão antiga precisa receber `PROTOCOL_MISMATCH`, não um erro estranho.
- Mudou schema do banco? Criar migration (nunca editar uma já aplicada).
- Decisão arquitetural relevante? Registrar ADR em `docs/adr/` e referenciar no PR.
- Mudança nas rotas que o celular e o PC usam precisa continuar atendendo a versão publicada, ou subir a versão do protocolo.

## 9. Testes

- Teste junto com o código (mesmo PR). Bug corrigido ganha teste que o reproduz.
- Padrão **Arrange–Act–Assert**; nomes descritivos (`it('rejects an expired invite')`).
- **Não** chamar o Windows de verdade nos testes automatizados: usar `FakePlatformAdapter`.
- Nuvem e PC: integração com SQLite temporário isolado por teste; sem dependência de rede externa.
- Testes não dependem de ordem, relógio real nem sleep fixo (usar fake timers).
- Metas iniciais de cobertura (linhas): `shared`, `server-common`, `cloud` e `server` ≥ 85%, `web` e `mobile` ≥ 70% (CI falha abaixo disso; revisar após a Fase 3).
- Fluxos críticos com E2E: cadastro, vínculo do PC, entrada do celular, edição com atualização em tempo real, toque → ação, offline.
- Teste manual no Windows real segue o checklist de TASKS.

## 10. Git e revisão

- **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`), escopo opcional (`feat(server): ...`).
- Trunk-based: branches curtas, PRs pequenos (ideal < 400 linhas), *squash merge*.
- Todo PR: descrição do porquê, como testar, screenshots/GIF se mexer em UI, checklist da §7 se tocar em segurança.
- CI obrigatório: lint, typecheck, testes, build, `pnpm audit` (alertas altos bloqueiam).
- Sem arquivos gerados, `.env` ou dados locais no repositório.
- Versão nova sai por tag (`v1.2.3`), da `master`, seguindo o [PUBLICAR](./PUBLICAR.md).

## 11. Performance

- Metas em PRD §8 (RNF-01 a RNF-04). Mudou algo na grade, animação ou conexão? Medir antes e depois no A10.
- Reconexão com backoff exponencial limitado e *jitter*; nada de laços de `setInterval` agressivos.
- Imagens: 256×256 WebP, ≤ 1 MB, cache por hash.

## 12. Documentação

- Mudou comportamento, contrato ou arquitetura? Atualizar o documento correspondente no mesmo PR.
- README raiz sempre com: o que é, demo (GIF/vídeo), como rodar, arquitetura resumida, link para `docs/`.
- Comentários explicam **por quê**, não **o quê**.

## 13. Definition of Done

Uma tarefa só está pronta quando:
- [ ] Critérios de aceite da tarefa em TASKS atendidos.
- [ ] Lint, typecheck, testes e build passando; cobertura dentro da meta.
- [ ] Estados de UI (carregando/vazio/erro/offline) tratados.
- [ ] Acessibilidade e tokens do DESIGN respeitados.
- [ ] Segurança: checklist da §7 conferido.
- [ ] Documentação atualizada; ADR criado se houve decisão relevante.
- [ ] Testado no aparelho real quando afetar o mobile; no Windows real quando afetar ações.

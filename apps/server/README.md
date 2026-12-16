# @tapdeck/server

Servidor local do Tapdeck (NestJS). Roda no Windows, guarda o deck, entrega a central web, pareia o celular por QR Code e executa a ação de cada botão. Arquitetura e regras: [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md) e [`docs/RULES.md`](../../docs/RULES.md).

## Como rodar

Na raiz do repositório:

```powershell
pnpm start:server
```

A central web abre em `http://localhost:3737`; no primeiro acesso, ela pede para criar o PIN. O QR Code aparece nela e também no terminal. Cada um vale por 2 minutos e para um aparelho só; **Enter** no terminal gera outro.

Para desenvolver com recarga automática, use `pnpm dev:server` e `pnpm dev:web`.

**Esqueceu o PIN?** Pare o servidor e rode `pnpm reset:pin`. O deck e os aparelhos continuam como estão.

Rode no Windows nativo e na sua sessão de usuário. No WSL ou como serviço, o servidor não controla a área de trabalho.

## Configuração

Todas as variáveis são opcionais.

| Variável           | Padrão                                           | Para quê                                                            |
| ------------------ | ------------------------------------------------ | ------------------------------------------------------------------- |
| `TAPDECK_PORT`     | `3737`                                           | Porta HTTP e WebSocket.                                             |
| `TAPDECK_HOST`     | detectado                                        | IP que vai no QR, se o PC tiver mais de uma rede.                   |
| `TAPDECK_DATA_DIR` | `%APPDATA%\Tapdeck`                              | Pasta dos dados.                                                    |
| `TAPDECK_ADAPTER`  | `windows` no Windows, `fake` nos outros sistemas | `fake` registra as ações sem executar nada: serve para desenvolver. |

## Rotas e eventos

| Contrato                  | Acesso                             | O que faz                                                                                                     |
| ------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `GET /api/health`         | rede local                         | Diz se o servidor está no ar.                                                                                 |
| `POST /api/pairing/claim` | rede local, limitado               | Troca o código do QR por um token.                                                                            |
| `GET /api/layout`         | token do aparelho ou sessão da web | Páginas e botões.                                                                                             |
| Socket.IO `/device`       | token do aparelho                  | `server:hello`, `layout:changed` e `button:press` com ack.                                                    |
| Socket.IO `/admin`        | sessão da web                      | `layout:changed`, `device:presence` e `activity:new`.                                                         |
| Demais rotas              | sessão da web                      | Páginas, botões, biblioteca, aparelhos e atividade. Lista em [ARCHITECTURE §5.3](../../docs/ARCHITECTURE.md). |

Pedidos de IP fora da rede local, ou vindos de uma página de outro site, são recusados.

## Banco de dados

SQLite com Drizzle, no arquivo `tapdeck.db` da pasta de dados. O schema está em `src/database/schema.ts`. Depois de mudá-lo, gere a migration; o servidor a aplica ao iniciar:

```powershell
pnpm --filter @tapdeck/server db:generate
```

Na primeira vez, os aparelhos do antigo `devices.json` são importados e o arquivo vira `devices.json.importado`.

## Testes

```powershell
pnpm --filter @tapdeck/server test
pnpm --filter @tapdeck/server test:cov
```

Os testes ficam ao lado do código (`*.spec.ts`). Os fluxos completos estão em `test/`: o do celular em `device-flow.spec.ts` e o da web em `admin-flow.spec.ts`. Cada teste usa um banco temporário, e nenhum aciona o Windows de verdade.

## Limitações atuais

- Ainda não dá para enviar imagens próprias para os botões (T2.5).
- Teclas não chegam a janelas abertas como administrador (ver [ADR-009](../../docs/adr/0009-teclas-no-windows.md)).

# @tapdeck/server

Servidor local do Tapdeck (NestJS). Roda no Windows, pareia o celular por QR Code e executa a ação de cada botão. Arquitetura e regras: [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md) e [`docs/RULES.md`](../../docs/RULES.md).

## Como rodar

Na raiz do repositório:

```powershell
pnpm start:server
```

O QR Code aparece no terminal. Ele vale por 2 minutos e para um aparelho só; **Enter** gera outro. Para desenvolver com recarga automática, use `pnpm dev:server`.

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

| Contrato                  | Acesso               | O que faz                                            |
| ------------------------- | -------------------- | ---------------------------------------------------- |
| `GET /api/health`         | rede local           | Diz se o servidor está no ar.                        |
| `POST /api/pairing/claim` | rede local, limitado | Troca o código do QR por um token.                   |
| `GET /api/layout`         | token do aparelho    | Páginas e botões.                                    |
| Socket.IO `/device`       | token do aparelho    | `server:hello` ao conectar e `button:press` com ack. |

Pedidos de IP fora da rede local são recusados.

## Testes

```powershell
pnpm --filter @tapdeck/server test
pnpm --filter @tapdeck/server test:cov
```

Os testes ficam ao lado do código (`*.spec.ts`). O fluxo completo, do pareamento ao toque, está em `test/device-flow.spec.ts`. Nenhum teste aciona o Windows de verdade.

## Limitações atuais

- Os 24 botões são fixos (`DEFAULT_LAYOUT`, em `packages/shared`). A edição pela web depende do banco (T2.2 e T2.4).
- Os aparelhos pareados ficam em `devices.json`, na pasta de dados, até o SQLite entrar. O token é guardado só como hash.
- Ainda não há tela para revogar um aparelho. Para desparear todos, pare o servidor, apague `devices.json` e inicie de novo.
- Teclas não chegam a janelas abertas como administrador (ver [ADR-009](../../docs/adr/0009-teclas-no-windows.md)).

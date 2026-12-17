# @tapdeck/server

O programa do PC (NestJS). Roda no Windows, vincula o PC a uma conta, guarda uma cópia do deck e executa a ação de cada botão quando um celular da mesma conta toca. Arquitetura e regras: [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md) e [`docs/RULES.md`](../../docs/RULES.md).

**Só o celular manda executar, e só pela rede local.** A nuvem avisa que há novidade, sem dados, e o programa busca a cópia nova. Ele ignora qualquer outro evento.

## Como rodar

Na raiz do repositório, com a nuvem rodando em outra janela (`pnpm start:cloud`):

```powershell
pnpm start:server
```

Na primeira vez, ele mostra um código e abre a web. Confira o código, aceite, e o PC está vinculado. **Enter** gera outro código se o primeiro vencer. Depois disso, ele conecta sozinho e continua funcionando com a nuvem fora do ar, com a última cópia.

Para desenvolver com recarga automática, use `pnpm dev:cloud`, `pnpm dev:web` e `pnpm dev:server`.

Rode no Windows nativo e na sua sessão de usuário. No WSL ou como serviço, ele não controla a área de trabalho.

## Configuração

Todas as variáveis são opcionais. O modelo está em [`.env.example`](.env.example).

| Variável            | Padrão                                           | Para quê                                                            |
| ------------------- | ------------------------------------------------ | ------------------------------------------------------------------- |
| `TAPDECK_CLOUD_URL` | `http://localhost:3800`                          | Endereço da nuvem. Fora da rede local, só com HTTPS.                |
| `TAPDECK_PORT`      | `3737`                                           | Porta HTTP e WebSocket.                                             |
| `TAPDECK_HOST`      | detectado                                        | IP que o celular usa, se o PC tiver mais de uma rede.               |
| `TAPDECK_DATA_DIR`  | `%APPDATA%\Tapdeck`                              | Pasta dos dados.                                                    |
| `TAPDECK_ADAPTER`   | `windows` no Windows, `fake` nos outros sistemas | `fake` registra as ações sem executar nada: serve para desenvolver. |

## O que ele atende

Só a rede local. Pedidos de fora dela, ou vindos de uma página de outro site, são recusados.

| Contrato            | Acesso                    | O que faz                                                  |
| ------------------- | ------------------------- | ---------------------------------------------------------- |
| `GET /api/health`   | rede local                | Diz se o programa está no ar.                              |
| `GET /api/layout`   | token do celular da conta | Páginas e botões.                                          |
| Socket.IO `/device` | token do celular da conta | `server:hello`, `layout:changed` e `button:press` com ack. |

## O que ele pede à nuvem

| Pedido                  | Para quê                                                                   |
| ----------------------- | -------------------------------------------------------------------------- |
| `POST /api/pcs/link`    | Pedir o código do vínculo e, com `/claim`, o token deste PC.               |
| `GET /api/pc/state`     | Copiar o deck e os celulares autorizados (só o hash do token de cada um).  |
| `POST /api/pc/activity` | Contar os toques, sem o conteúdo da ação.                                  |
| Socket.IO `/pc`         | Receber `sync:changed`; informar o endereço na rede e quem está conectado. |

## Dados no PC

SQLite com Drizzle, no arquivo `tapdeck.db` da pasta de dados: o token deste PC, a cópia do deck e os toques que a nuvem ainda não recebeu. Desvincular apaga os três.

Quem usava a versão com PIN tem o banco antigo guardado em `tapdeck.db.antes-das-contas`. Para levar aquele deck para a conta, exporte o backup na versão antiga e importe na web.

O schema está em `src/database/schema.ts`. Depois de mudá-lo, gere a migration; o programa a aplica ao abrir:

```powershell
pnpm --filter @tapdeck/server db:generate
```

## Testes

```powershell
pnpm --filter @tapdeck/server test
pnpm --filter @tapdeck/server test:cov
```

Os testes ficam ao lado do código (`*.spec.ts`). Os fluxos completos estão em `test/`: o do celular em `device-flow.spec.ts` e o da nuvem em `cloud-flow.spec.ts`, com uma nuvem falsa que segue os mesmos contratos. Cada teste usa um banco temporário, e nenhum aciona o Windows de verdade.

## Limitações atuais

- Teclas não chegam a janelas abertas como administrador (ver [ADR-009](../../docs/adr/0009-teclas-no-windows.md)).
- Um celular removido da conta continua aceito enquanto o PC estiver sem internet, porque a notícia ainda não chegou.

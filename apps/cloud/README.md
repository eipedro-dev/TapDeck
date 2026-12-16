# @tapdeck/cloud

A parte online do Tapdeck (NestJS): contas, deck, biblioteca, celulares e PCs de cada pessoa. Entrega também a central web, no mesmo endereço.

**A nuvem não executa nada no PC.** O toque vai do celular direto ao PC, pelo Wi-Fi. Ela só avisa o PC de que há novidade, e ele busca o deck.

Arquitetura e regras: [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md) e [`docs/RULES.md`](../../docs/RULES.md).

## Como rodar

Na raiz do repositório, sem configurar nada:

```powershell
pnpm start:cloud
```

Ela abre em `http://localhost:3800`. Sem nenhuma conta, o terminal mostra o link do primeiro cadastro, que vira o administrador. Os e-mails de nova senha também aparecem no terminal.

Para desenvolver com recarga automática, use `pnpm dev:cloud` e `pnpm dev:web`.

## Configuração

No PC, tudo é opcional. Na hospedagem, a nuvem não sobe se faltar uma variável marcada como obrigatória.

| Variável                       |  Obrigatória   | Segredo | Para quê                                                          |
| ------------------------------ | :------------: | :-----: | ----------------------------------------------------------------- |
| `NODE_ENV`                     |      sim       |         | `production` exige HTTPS e as variáveis abaixo.                   |
| `PORT`                         |                |         | Porta. A hospedagem define sozinha; o padrão é `3800`.            |
| `TAPDECK_CLOUD_ORIGIN`         | fora do Render |         | Endereço público da web. No Render, vem de `RENDER_EXTERNAL_URL`. |
| `TAPDECK_CLOUD_DATABASE_URL`   |      sim       |         | Banco no Turso. Sem ela, usa o arquivo `data/cloud.db`.           |
| `TAPDECK_CLOUD_DATABASE_TOKEN` |    no Turso    |   sim   | Acesso ao banco.                                                  |
| `TAPDECK_CLOUD_JWT_SECRET`     |      sim       |   sim   | Assina as sessões.                                                |
| `TAPDECK_CLOUD_SETUP_INVITE`   |      sim       |   sim   | Código do primeiro cadastro.                                      |
| `TAPDECK_CLOUD_MAIL_URL`       |      sim       |         | Script do Gmail que envia os e-mails.                             |
| `TAPDECK_CLOUD_MAIL_SECRET`    |      sim       |   sim   | Senha desse script.                                               |
| `TAPDECK_CLOUD_PROXY_HOPS`     |                |         | Proxies da hospedagem na frente: define de quem é cada IP.        |

O modelo está em [`.env.example`](.env.example). Nenhum segredo entra no Git.

## Publicar

A hospedagem está descrita em [`render.yaml`](../../render.yaml), e o passo a passo em [`docs/PUBLICAR.md`](../../docs/PUBLICAR.md). Com a nuvem no ar, confira HTTPS, cabeçalhos, rotas fechadas e a leitura do IP:

```powershell
pnpm check:cloud https://seu-tapdeck.onrender.com
```

## Quem pode o quê

Toda rota exige a sessão do navegador, a não ser que diga outra coisa com `@Access(...)`. Os testes em `test/isolation.spec.ts` percorrem todas as rotas e falham se uma nova ficar sem decisão.

| Acesso    | Quem é                                                        |
| --------- | ------------------------------------------------------------- |
| `public`  | Qualquer um: cadastro, login, recuperação e troca de códigos. |
| `web`     | Conta aberta no navegador (padrão).                           |
| `admin`   | Como `web`, e administrador: convites.                        |
| `account` | Sessão do navegador ou do celular.                            |
| `pc`      | Um PC vinculado, com o token dele.                            |

| Canal Socket.IO | Quem entra    | O que passa                                                                                    |
| --------------- | ------------- | ---------------------------------------------------------------------------------------------- |
| `/web`          | sessão da web | Só recebe: `layout:changed`, `device:presence`, `pc:presence`, `activity:new`, `sync:changed`. |
| `/pc`           | token do PC   | Recebe só `sync:changed`, sem dados. Envia `pc:status` e `pc:devices`.                         |

## Banco de dados

SQLite com Drizzle, no Turso ou em arquivo. O schema está em `src/database/schema.ts`. Depois de mudá-lo, gere a migration; a nuvem a aplica ao iniciar:

```powershell
pnpm --filter @tapdeck/cloud db:generate
```

Toda tabela de dados tem `userId`, e toda consulta filtra por ele.

## Testes

```powershell
pnpm --filter @tapdeck/cloud test
pnpm --filter @tapdeck/cloud test:cov
```

Os de unidade ficam ao lado do código (`*.spec.ts`) e os fluxos completos em `test/`, com HTTP e Socket.IO de verdade. O banco fica só na memória, e nenhum teste usa a internet.

## Limitações atuais

- Roda em **uma instância só**: códigos curtos, limites por IP e presença ficam na memória.
- Reiniciar a nuvem invalida os códigos de QR e de vínculo abertos, que já valem por poucos minutos.

# @tapdeck/web — central de configuração

SPA em React (Vite + TanStack Router + TanStack Query + Tailwind v4 + shadcn/ui). Cada pessoa entra na própria conta, monta o deck, vincula o PC e conecta o celular. Tudo fica na nuvem; nada é salvo no navegador.

No dia a dia, a própria nuvem entrega a central, no mesmo endereço (`pnpm start:cloud`, em `http://localhost:3800`). Para desenvolver, rode os dois na raiz do repositório:

```bash
pnpm dev:cloud                    # nuvem na porta 3800
pnpm dev:web                      # http://localhost:5173, encaminha /api e /socket.io para a nuvem
```

Se a nuvem estiver em outra porta, defina `TAPDECK_CLOUD_PORT` ao rodar `pnpm dev:web`.

| Rotas                                                          | Quem vê                          |
| -------------------------------------------------------------- | -------------------------------- |
| `/entrar`, `/cadastro`, `/recuperar`, `/nova-senha`, `/baixar` | Qualquer pessoa                  |
| `/vincular`                                                    | Quem entrou na conta, sem o menu |
| As de `src/routes/_app/`                                       | Quem entrou na conta             |

A sessão fica em cookies que o JavaScript não lê. Quando ela vence, `src/api/session.ts` renova uma vez e repete o pedido.

```bash
pnpm --filter @tapdeck/web test
pnpm --filter @tapdeck/web typecheck
pnpm --filter @tapdeck/web build
```

Os testes usam uma nuvem falsa em memória (`src/test/fake-api.ts`). Como os dados chegam à tela: [ARCHITECTURE §7](../../docs/ARCHITECTURE.md).

Origem: protótipo de interface criado no Lovable e convertido para SPA.

# @tapdeck/web — central de configuração

SPA em React (Vite + TanStack Router + TanStack Query + Tailwind v4 + shadcn/ui). Edita o deck no servidor do Tapdeck, que guarda tudo. Nada fica salvo no navegador.

No dia a dia, o próprio servidor entrega a central em `http://localhost:3737` (`pnpm start:server`). Para desenvolver, rode os dois na raiz do repositório:

```bash
pnpm dev:server                   # servidor na porta 3737
pnpm dev:web                      # http://localhost:5173, encaminha /api e /socket.io para o servidor
```

Se o servidor estiver em outra porta, defina `TAPDECK_PORT` também ao rodar `pnpm dev:web`.

```bash
pnpm --filter @tapdeck/web test
pnpm --filter @tapdeck/web typecheck
pnpm --filter @tapdeck/web build
```

Os testes usam um servidor falso em memória (`src/test/fake-api.ts`). Como os dados chegam à tela: [ARCHITECTURE §6](../../docs/ARCHITECTURE.md).

Origem: protótipo de interface criado no Lovable e convertido para SPA.

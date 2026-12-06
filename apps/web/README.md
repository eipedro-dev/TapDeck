# @tapdeck/web — central de configuração

SPA em React (Vite + TanStack Router + Tailwind v4 + shadcn/ui). Em produção é servida pelo servidor do Tapdeck; em desenvolvimento roda sozinha com dados de exemplo salvos no navegador.

```bash
pnpm dev:web                      # na raiz do monorepo → http://localhost:5173
pnpm --filter @tapdeck/web test
pnpm --filter @tapdeck/web typecheck
pnpm --filter @tapdeck/web build
```

Origem: protótipo de interface criado no Lovable e convertido para SPA (sem SSR, sem servidor próprio). Veja `docs/MIGRACAO-LOVABLE.md` para o que ainda precisa ser adaptado aos contratos do Tapdeck.

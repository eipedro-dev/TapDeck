# Tapdeck

Transforma um smartphone Android em um painel de controle personalizável (estilo Stream Deck) para computadores Windows, pela rede Wi-Fi local.

> **Status:** Fase 0 (fundação). Veja o plano em [`docs/TASKS.md`](docs/TASKS.md) e o passo a passo em [`docs/F0-GUIA.md`](docs/F0-GUIA.md).

| Parte | Pasta | Tecnologia |
|---|---|---|
| Mobile (painel) | `apps/mobile` | Expo / React Native |
| Web (central de configuração) | `apps/web` | React + Vite + Tailwind |
| Servidor local (Windows) | `apps/server` | NestJS + SQLite + Socket.IO |
| Contratos compartilhados | `packages/shared` | TypeScript + zod |
| Design tokens | `packages/design-tokens` | TypeScript (+ CSS gerado) |

## Começando

Pré-requisitos: Node 22+, git e pnpm (`corepack enable`). **Clone/extraia o repositório no disco do Windows** (por exemplo `C:\dev\tapdeck`), não dentro do WSL.

```bash
git init            # antes do install, para os hooks do husky serem instalados
pnpm install
pnpm build:packages
pnpm test
pnpm doctor         # diagnóstico do ambiente
```

## Documentação

[`PRD`](docs/PRD.md) · [`ARCHITECTURE`](docs/ARCHITECTURE.md) · [`RULES`](docs/RULES.md) · [`DESIGN`](docs/DESIGN.md) · [`TASKS`](docs/TASKS.md) · [`Spikes`](docs/spikes.md) · [`ADRs`](docs/adr)

## Licença

A definir.

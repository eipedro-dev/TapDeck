# ADR-003 — Onde o servidor guarda os dados

- **Status:** Aceita
- **Data:** 2026-12-16

## Contexto
O deck, a biblioteca, os aparelhos e o PIN precisam sobreviver a um reinício. É um servidor para uma
pessoa, no próprio PC, e instalar um banco à parte seria trabalho demais para quem usa.

## Decisão
SQLite em um arquivo (`tapdeck.db`), acessado por `better-sqlite3` com Drizzle ORM. As mudanças de schema
são migrations versionadas, aplicadas pelo servidor ao iniciar. WAL e chaves estrangeiras ficam ligados.

## Alternativas consideradas
- Arquivo JSON, como era com `devices.json`: simples, mas sem transação. Mover dois botões ao mesmo tempo
  poderia deixar o deck pela metade.
- Prisma: traz um motor à parte, que complica o empacotamento futuro.
- `node:sqlite`, do próprio Node: dispensaria a dependência nativa, mas o projeto aceita Node 22 e o
  módulo ainda muda entre versões. Vale rever depois.

## Consequências
- As consultas são síncronas. Para este volume, isso simplifica o código e não pesa.
- `better-sqlite3` é nativo: no Windows com Node 24 e 26 ele já vem compilado, sem exigir o Visual Studio.
- Fazer backup é copiar a pasta de dados com o servidor parado.

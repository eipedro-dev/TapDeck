# ADR-009 — Como enviar teclas e comandos ao Windows

- **Status:** Aceita
- **Data:** 2026-12-06

## Contexto
O servidor precisa executar atalhos, teclas de mídia, bloquear o PC e abrir apps com latência baixa
(meta: toque → ação p95 ≤ 250 ms, incluindo rede).

## Decisão
Usar uma sessão persistente do PowerShell (processo único, comandos enviados por stdin) atrás da interface
PlatformAdapter, sem dependência nativa de teclado. Bloquear, suspender e abrir apps seguem com
rundll32/explorer.exe via spawn (sem shell).

## Alternativas consideradas
- PowerShell novo por ação: p50 392 ms / p95 440 ms no spike S1 — não atende a meta.
- Biblioteca nativa de teclado (fork do nut.js): não testada; só vale se a sessão persistente falhar.

## Consequências
- Latência medida: p50 1 ms / p95 12 ms.
- O processo PowerShell precisa ser reiniciado se morrer (reconexão automática no adapter).
- Janelas elevadas (administrador) podem ignorar as teclas (UIPI): documentar a limitação.
- Cada tecla fica pressionada por 50 ms (2026-12-16). Programas como o OBS não recebem a tecla: olham o
  teclado a cada 25 ms, mais ou menos. Com o toque instantâneo, uma simulação percebeu 0 de 8; com 50 ms, 8 de 8.

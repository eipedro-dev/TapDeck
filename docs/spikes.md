# Spikes da Fase 0 — resultados

> Preencha cada seção com números reais. Riscos novos entram no PRD §11; decisões viram ADR.

**Aparelho:** Samsung Galaxy A10 — Android ____ · RAM ____ · **PC:** Windows ____ · **Rede:** ____ (2,4 GHz / 5 GHz)

## S1 — Executar ações no Windows

| Ação | PowerShell (cold) | PowerShell (warm) | Biblioteca nativa | Observações |
|---|---|---|---|---|
| Volume +/− | ___ ms | ___ ms | ___ ms | |
| Mudo / mídia | | | | |
| Win+PrintScreen | | | | Salvou em Imagens › Capturas de tela? |
| Win+Alt+R (gravar) | | | | Game Bar habilitada? |
| Win+Shift+S | | | | |
| Bloquear | | n/a | n/a | |
| Suspender | | n/a | n/a | Hibernou? (`powercfg /a`) |
| Calculadora (UWP) | | n/a | n/a | |
| Abrir URL | | n/a | n/a | |
| Janela elevada (admin) | | | | Atalhos ignorados? |

**Decisão (ADR-009):** ______________________________________________

## S2 — Rede (celular ↔ PC)

- HTTP sem TLS no A10 (Expo Go / dev build): ☐ funcionou ☐ bloqueado — detalhe: ____
- WebSocket conectou: ☐ sim ☐ não
- Eco Socket.IO (50 pings): p50 = ___ ms · p95 = ___ ms · máx = ___ ms
- Referência no próprio PC (`client-node.mjs`): p50 = ___ ms
- Problemas de rede (isolamento de clientes, perfil Público, firewall): ____

## S3 — Leitura de QR

- Tempo até a 1ª leitura: ___ ms · Funciona com pouca luz? ____ · Tela do monitor × papel? ____

## S4 — Performance da grade (4×6, Reanimated, ícones)

- `adb shell dumpsys gfxinfo <pacote>`: Janky frames = ___ % (meta: baixo) · 50º/90º/95º/99º percentil de frame: ____
- Sensação ao tocar/arrastar: ____ · Custo do pacote de ícones (`reicon-react-native`): ____ · Dependências extras (react-native-svg?): ____

## Riscos novos / ajustes nos documentos

- ____

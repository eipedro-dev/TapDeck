# Tapdeck — PRD (Documento de Requisitos do Produto)

> **Versão:** 0.1 (rascunho) · **Data:** 2026-12-02 · **Idioma:** pt-BR (versão em inglês planejada)
> **Relacionados:** [ARCHITECTURE](./ARCHITECTURE.md) · [DESIGN](./DESIGN.md) · [RULES](./RULES.md) · [TASKS](./TASKS.md)

---

## 1. Visão geral

O **Tapdeck** transforma um smartphone Android (ponto de partida: um Samsung Galaxy A10 sem uso) em um painel de controle personalizável para computadores Windows, com uma experiência semelhante à de um Stream Deck.

O sistema tem três partes:

| Parte | O que é | Papel |
|---|---|---|
| **Mobile** (`apps/mobile`) | App Android (React Native + Expo) | Painel de botões. Toca → executa ação no PC. |
| **Web** (`apps/web`) | SPA React (Vite + Tailwind) | Central de configuração: páginas, botões, biblioteca, dispositivos. |
| **Server** (`apps/server`) | Node.js/NestJS rodando no Windows | Fonte da verdade (SQLite), tempo real e execução das ações no Windows. |

Toda a comunicação ocorre pela **rede Wi-Fi local**. Não há nuvem nem conta de usuário no MVP.

## 2. Problema e oportunidade

- Um Stream Deck físico é caro e há um celular parado em casa.
- Atalhos, mídia, captura de tela e abertura de apps ficam espalhados em teclas e menus.
- Soluções prontas costumam depender de nuvem, assinatura ou não permitem a identidade visual própria.

**Oportunidade:** uma ferramenta pessoal, local e segura que reaproveita hardware e serve como **projeto de portfólio** (integração web + mobile + desktop, tempo real, segurança em rede local, testes e design system).

## 3. Objetivos e não-objetivos

### Objetivos
1. Executar ações no Windows a partir do celular com latência baixa e feedback imediato.
2. Configurar tudo pela central web, com edição visual (drag and drop) e prévia.
3. Parear o celular com segurança (QR Code + token por dispositivo, revogável).
4. Ter identidade visual própria e consistente (Design System).
5. Arquitetura modular e testada desde o início, pronta para crescer.

### Não-objetivos (MVP)
- Executar **comandos/scripts arbitrários** (fica para o futuro, com allowlist).
- Contas, nuvem, sincronização remota ou acesso fora da rede local.
- iOS, macOS, Linux.
- Edição de botões no celular (o celular só executa e tem configurações locais).
- Macros de múltiplos passos, pastas/subpáginas, sliders (volume absoluto), integração OBS/Spotify.
- Instalador, app de bandeja (system tray) e TLS (ver pós-MVP).

## 4. Usuário e cenários

**Usuário principal:** o próprio desenvolvedor (uso pessoal), no PC com Windows e o Galaxy A10 em um suporte na mesa.

| # | Cenário |
|---|---|
| C1 | Durante uma call, toca em **Mudo** e **Volume −** sem sair do app em foco. |
| C2 | Antes de levantar, toca em **Bloquear PC**. |
| C3 | Toca em **Gravar tela** para iniciar/parar uma gravação. |
| C4 | Na web, arrasta **Calculadora** da biblioteca para a grade, troca a cor e o ícone; o celular atualiza na hora. |
| C5 | Troca de celular: gera novo QR, pareia, e revoga o aparelho antigo. |
| C6 | O PC reinicia: o celular mostra o layout em cache como "offline" e reconecta sozinho quando o servidor volta. |

## 5. Escopo do MVP

**Dentro:**
- Central web completa de configuração (páginas, botões, biblioteca, dispositivos, atividade).
- App mobile que exibe a grade, executa ações, mostra status e funciona com cache offline (somente visualização).
- Servidor local com SQLite, API REST, canal em tempo real, pareamento por QR e executores Windows.
- Biblioteca inicial com **68 botões prontos** (§7).
- Tema escuro único, micro animações, vibração opcional e indicadores de status.
- Testes automatizados desde o começo e CI.

**Fora:** tudo listado em "Não-objetivos" e na seção 13.

## 6. Requisitos funcionais

Prioridade: **P0** = MVP obrigatório · **P1** = MVP desejável · **P2** = pós-MVP próximo.

### 6.1 Mobile (RF-M)
| ID | Requisito | Prior. |
|---|---|---|
| RF-M01 | Parear escaneando o QR Code exibido na central web. | P0 |
| RF-M02 | Exibir a grade da página atual com ícone/imagem, cor e rótulo de cada botão. | P0 |
| RF-M03 | Navegar entre páginas por deslize horizontal, com indicador de página. | P0 |
| RF-M04 | Ao tocar, mostrar micro animação **imediata** e enviar o pedido de execução ao servidor. | P0 |
| RF-M05 | Exibir o estado do botão: *executando → sucesso / erro*. | P0 |
| RF-M06 | Exibir status de conexão: *conectado / reconectando / offline*. | P0 |
| RF-M07 | Offline: mostrar o último layout em cache, botões desabilitados, toque não executa nada. | P0 |
| RF-M08 | Atualizar o layout em tempo real quando alterado na web. | P0 |
| RF-M09 | Vibração ao tocar, com opção de ligar/desligar. | P0 |
| RF-M10 | Manter a tela ligada enquanto o painel está aberto (opção). | P1 |
| RF-M11 | Esquecer o servidor e refazer o pareamento. | P0 |
| RF-M12 | Código de pareamento manual (fallback se a câmera falhar). A tela foi antecipada para a Fase 1, com dados simulados; o suporte no servidor continua P2. | P2 |

### 6.2 Web (RF-W)
| ID | Requisito | Prior. |
|---|---|---|
| RF-W01 | Primeiro acesso: definir o PIN de administrador (somente a partir do próprio PC). | P0 |
| RF-W02 | Login por PIN, com bloqueio progressivo após tentativas erradas. | P0 |
| RF-W03 | Páginas: criar, renomear, reordenar, excluir; tamanho da grade com **mínimo 2×3** e máximo configurável. | P0 |
| RF-W04 | Editor visual: adicionar, mover/trocar (drag and drop) e remover botões na grade. | P0 |
| RF-W05 | Editar botão: rótulo, **ícone** (set embutido) ou **imagem** (upload), **cor** e ação. | P0 |
| RF-W06 | Biblioteca com os 68 botões iniciais (§7), favoritos e botões personalizados; adicionar à grade por arrastar ou clique. | P0 |
| RF-W07 | Criar botão personalizado a partir dos tipos: atalho de teclado, abrir app, abrir URL, mídia, sistema. | P0 |
| RF-W08 | Pareamento: gerar QR (expira em 2 min, uso único); listar dispositivos (nome, última conexão, online/offline); renomear; revogar. | P0 |
| RF-W09 | Atividade: lista das últimas ações executadas (dispositivo, botão, resultado, duração). | P1 |
| RF-W10 | Prévia de como a página aparece no celular. | P1 |
| RF-W11 | "Testar agora": executar a ação do botão a partir do editor. | P1 |
| RF-W12 | Alterações refletidas em tempo real no celular e em outras abas. | P0 |
| RF-W13 | Exportar/importar configuração (JSON). | P2 |

### 6.3 Server (RF-S)
| ID | Requisito | Prior. |
|---|---|---|
| RF-S01 | Persistir configuração em SQLite (fonte da verdade). | P0 |
| RF-S02 | Expor API REST e canal em tempo real na rede local. | P0 |
| RF-S03 | Executar ações no Windows por um **catálogo fechado** de tipos. | P0 |
| RF-S04 | Autenticar dispositivos por token individual e permitir revogação imediata. | P0 |
| RF-S05 | Servir a aplicação web (build estático). | P1 |
| RF-S06 | Registrar atividade (log de ações com retenção de 30 dias). | P1 |
| RF-S07 | Informar interfaces de rede disponíveis para o QR de pareamento. | P0 |
| RF-S08 | Aceitar conexões apenas de IPs de rede privada e loopback. | P0 |

## 7. Biblioteca inicial (68 botões)

A biblioteca fica no banco. Os itens abaixo são os padrões: o servidor os atualiza a cada início a partir de `packages/shared/src/library.ts`, e eles não podem ser editados nem excluídos. Os botões personalizados e os favoritos também ficam no banco e nunca são tocados por essa atualização.

| # | Botão | Categoria | Ação |
|---|---|---|---|
| 1 | Google Chrome | Aplicativos | `open_app: chrome.exe` |
| 2 | Spotify | Aplicativos | `open_app: spotify.exe` |
| 3 | Notion | Aplicativos | `open_app: notion.exe` |
| 4 | Slack | Aplicativos | `open_app: slack.exe` |
| 5 | Discord | Aplicativos | `open_app: discord.exe` |
| 6 | Figma | Aplicativos | `open_app: figma.exe` |
| 7 | Microsoft Word | Aplicativos | `open_app: winword.exe` |
| 8 | Microsoft Excel | Aplicativos | `open_app: excel.exe` |
| 9 | PowerPoint | Aplicativos | `open_app: powerpnt.exe` |
| 10 | WhatsApp | Aplicativos | `open_app: 5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App` |
| 11 | Visual Studio Code | Aplicativos | `open_app: code.exe` |
| 12 | GitHub | Aplicativos | `open_url: https://github.com` |
| 13 | Docker Desktop | Aplicativos | `open_app: docker desktop.exe` |
| 14 | Explorador | Aplicativos | `hotkey: Win+E` |
| 15 | Calculadora | Aplicativos | `open_app: Microsoft.WindowsCalculator_8wekyb3d8bbwe!App` |
| 16 | Canva | Aplicativos | `open_url: https://www.canva.com` |
| 17 | Abrir app | Aplicativos | `open_app` (modelo: pede o dado ao adicionar) |
| 18 | Volume + | Áudio e sistema | `media: volume_up` |
| 19 | Volume − | Áudio e sistema | `media: volume_down` |
| 20 | Silenciar som | Áudio e sistema | `media: mute` |
| 21 | Reproduzir / pausar | Áudio e sistema | `media: play_pause` |
| 22 | Próxima faixa | Áudio e sistema | `media: next` |
| 23 | Faixa anterior | Áudio e sistema | `media: previous` |
| 24 | Parar | Áudio e sistema | `media: stop` |
| 25 | Recortar tela | Áudio e sistema | `hotkey: Win+Shift+S` |
| 26 | Capturar tela | Áudio e sistema | `hotkey: Win+PrintScreen` |
| 27 | Bloquear PC | Áudio e sistema | `system: lock` |
| 28 | Suspender | Áudio e sistema | `system: sleep` |
| 29 | Gerenciador de tarefas | Áudio e sistema | `hotkey: Ctrl+Shift+Esc` |
| 30 | Área de trabalho | Áudio e sistema | `hotkey: Win+D` |
| 31 | Alternar janela | Áudio e sistema | `hotkey: Alt+Tab` |
| 32 | Configurações | Áudio e sistema | `open_app: ms-settings:` |
| 33 | Steam | Jogos e streaming | `open_app: steam.exe` |
| 34 | Epic Games | Jogos e streaming | `open_app: Epic Games Launcher.lnk` |
| 35 | Valorant | Jogos e streaming | `open_app: VALORANT.lnk` |
| 36 | Twitch | Jogos e streaming | `open_url: https://www.twitch.tv` |
| 37 | YouTube | Jogos e streaming | `open_url: https://studio.youtube.com` |
| 38 | OBS Studio | Jogos e streaming | `open_app: OBS Studio.lnk` |
| 39 | Game Bar | Jogos e streaming | `hotkey: Win+G` |
| 40 | Gravar tela | Jogos e streaming | `hotkey: Win+Alt+R` |
| 41 | Iniciar transmissão | Jogos e streaming | `hotkey: Ctrl+Shift+S` |
| 42 | Cena principal | Jogos e streaming | `hotkey: Ctrl+1` |
| 43 | Microfone da live | Jogos e streaming | `hotkey: Ctrl+Shift+M` |
| 44 | Salvar clipe | Jogos e streaming | `hotkey: Alt+F10` |
| 45 | OBS: cena 1 | Jogos e streaming | `hotkey: F13` |
| 46 | OBS: cena 2 | Jogos e streaming | `hotkey: F14` |
| 47 | OBS: cena 3 | Jogos e streaming | `hotkey: F15` |
| 48 | OBS: cena 4 | Jogos e streaming | `hotkey: F16` |
| 49 | OBS: cena 5 | Jogos e streaming | `hotkey: F17` |
| 50 | OBS: iniciar/parar live | Jogos e streaming | `hotkey: F18` |
| 51 | OBS: gravação | Jogos e streaming | `hotkey: F19` |
| 52 | OBS: salvar replay | Jogos e streaming | `hotkey: F21` |
| 53 | OBS: mutar microfone | Jogos e streaming | `hotkey: F22` |
| 54 | OBS: mutar áudio do PC | Jogos e streaming | `hotkey: F23` |
| 55 | OBS: transição | Jogos e streaming | `hotkey: F24` |
| 56 | Discord: mutar mic | Jogos e streaming | `hotkey: Ctrl+F13` |
| 57 | Discord: ensurdecer | Jogos e streaming | `hotkey: Ctrl+F14` |
| 58 | YouTube Studio | Jogos e streaming | `open_url: https://studio.youtube.com` |
| 59 | Painel da Twitch | Jogos e streaming | `open_url: https://dashboard.twitch.tv` |
| 60 | Abrir site | Navegação | `open_url` (modelo: pede o dado ao adicionar) |
| 61 | Nova guia | Navegação | `hotkey: Ctrl+T` |
| 62 | Reabrir guia | Navegação | `hotkey: Ctrl+Shift+T` |
| 63 | Copiar | Navegação | `hotkey: Ctrl+C` |
| 64 | Colar | Navegação | `hotkey: Ctrl+V` |
| 65 | Desfazer | Navegação | `hotkey: Ctrl+Z` |
| 66 | Refazer | Navegação | `hotkey: Ctrl+Y` |
| 67 | Emojis | Navegação | `hotkey: Win+Period` |
| 68 | Cronômetro | Navegação | `open_app: Microsoft.WindowsAlarms_8wekyb3d8bbwe!App` |

Observações:

- **Volume:** cada toque muda 2%, o passo do Windows.
- **Gravar tela** e **Game Bar** dependem de a Xbox Game Bar estar habilitada.
- **Suspender:** com a hibernação ativa, o Windows pode hibernar.
- **OBS e Discord:** estes botões só enviam um atalho, e o programa precisa ter o mesmo atalho configurado. Os que usam F13 a F24 não conflitam com nada, porque os teclados comuns não têm essas teclas. Para configurar, clique no campo do atalho dentro do programa e toque no botão no celular (passo a passo no README).
- **OBS: salvar replay** precisa do Replay Buffer ligado, e **OBS: transição** é usada no Modo Estúdio.
- **Iniciar transmissão, Cena principal, Microfone da live** e **Salvar clipe** seguem a mesma ideia, com atalhos de teclado comum.
- **Aplicativos** abrem se estiverem instalados. Se não, o toque avisa que não funcionou.

Desligar/Reiniciar ficam de fora do MVP por serem destrutivos; entrarão depois com confirmação (segurar para confirmar). Inserir texto também fica de fora: não existe no catálogo fechado de ações.

## 8. Requisitos não funcionais

| ID | Categoria | Requisito (metas a validar no aparelho) |
|---|---|---|
| RNF-01 | Desempenho | Feedback visual local < 100 ms após o toque. |
| RNF-02 | Desempenho | Latência toque → ação no PC: p95 ≤ 250 ms em Wi-Fi local. |
| RNF-03 | Desempenho | Animações a 60 fps no Galaxy A10 (hardware modesto). |
| RNF-04 | Desempenho | Abertura do app (cold start) ≤ 3 s até a grade em cache. |
| RNF-05 | Segurança | Cliente nunca envia comandos; só o ID do botão. Detalhes em ARCHITECTURE §8. |
| RNF-06 | Segurança | Tokens guardados apenas como hash no servidor e em armazenamento seguro no celular. |
| RNF-07 | Confiabilidade | Reconexão automática com backoff; servidor tolera reinício sem perder dados. |
| RNF-08 | Usabilidade | Alvo de toque ≥ 48 dp; contraste conforme DESIGN §7. |
| RNF-09 | Compatibilidade | Windows 10/11 (alvo principal: 11); Android do A10 (validar versão); Chrome/Edge/Firefox recentes. |
| RNF-10 | Privacidade | Dados 100% locais; sem telemetria. |
| RNF-11 | Qualidade | Testes unitários, integração, componentes e E2E; CI obrigatório. |
| RNF-12 | Manutenibilidade | Contratos únicos em `packages/shared`; código específico do Windows isolado em um adapter. |
| RNF-13 | i18n | UI em pt-BR, com textos centralizados para facilitar o inglês. |

## 9. Fluxos principais

**Pareamento:** Web › "Parear dispositivo" → QR com endereço do PC e código único → App escaneia → servidor valida e devolve token → app guarda o token e conecta → aparece em "Dispositivos".

**Executar botão:** toque → animação local → pedido ao servidor → servidor valida token, busca a ação do botão no banco e executa → resposta *ok/erro* → estado de sucesso/erro no botão → registro na atividade.

**Editar layout:** Web altera → servidor valida e grava (revisão +1) → notifica dispositivos → celular busca o layout novo e redesenha.

**Offline:** perda de conexão → status "offline", botões desabilitados, layout em cache → reconexão automática → status volta a "conectado".

## 10. Métricas de sucesso

- Demo ponta a ponta funcionando no Galaxy A10 + Windows (vídeo/GIF no README).
- Latência p95 dentro da meta, medida e documentada.
- CI verde; cobertura mínima definida em RULES §9.
- Os 68 botões validados manualmente no Windows (checklist em TASKS).
- Documentação completa (estes 5 arquivos + README) e ADRs registrados.

## 11. Riscos

| Risco | Impacto | Mitigação |
|---|---|---|
| Janelas elevadas (administrador) ignoram teclas injetadas por processo sem elevação | Atalhos não funcionam nessas janelas | Documentar limitação; opção futura de executar elevado. |
| Biblioteca de teclas no Node ter manutenção incerta | Bloqueio nos atalhos | `PlatformAdapter` isola a escolha; spike na Fase 0 compara alternativas. |
| Hardware modesto do A10 | Animações travando | Orçamento de performance, Reanimated, sem blur/sombras pesadas; medir cedo. |
| HTTP sem criptografia na LAN | Token interceptável em rede hostil | Só redes privadas, token por dispositivo revogável; TLS com fingerprint no pós-MVP. |
| "Gravar tela" depende do Xbox Game Bar | Botão não faz nada se desativada | Documentar; integração OBS no pós-MVP. |
| "Suspender" pode hibernar | Comportamento inesperado | Documentar (`powercfg`). |
| Roteador com isolamento de clientes / perfil de rede Pública / firewall | Celular não alcança o PC | Guia de troubleshooting + script de regra de firewall. |
| Desenvolver UI com mocks e divergir do server real | Retrabalho | Contratos compartilhados (zod) e spikes de risco antes da UI. |
| Server dentro do WSL2 não controla o Windows nem é alcançável facilmente | Ações não executam | Rodar o server no **Windows nativo**. |

## 12. Premissas (confirmar)

- **P-01 (decidida):** a grade de uma página nova é de **4 colunas × 3 linhas (12 botões)**, a mesma do painel do celular em paisagem.
- **P-02:** No MVP o celular não edita botões; só executa e tem configurações locais (vibração, tela ligada, esquecer servidor).
- **P-03 (validada):** NestJS, Drizzle + better-sqlite3 e pnpm workspaces (ver ARCHITECTURE).
- **P-04:** Código, commits e testes em inglês; documentação e UI em português.
- **P-05:** O servidor roda na sessão do usuário (não como serviço do Windows).
- **P-06:** Limite máximo de grade sugerido: 8 colunas × 12 linhas.

## 13. Pós-MVP (ordem sugerida)

1. App de bandeja + inicialização com o Windows (Electron ou Tauri).
2. TLS com certificado autoassinado e *pinning* via QR.
3. Edição de botões pelo celular.
4. Volume absoluto/sliders, integração OBS WebSocket, integração com player de mídia.
5. Pastas/subpáginas e macros de múltiplos passos.
6. Comando personalizado com allowlist e confirmação.
7. Importar/exportar configuração, undo/redo.
8. Código de pareamento manual.
9. Versão em inglês (docs + UI).
10. Nuvem/contas (futuro distante).
11. Adapters para macOS/Linux.

## 14. Questões em aberto

- Nome e ícone oficiais do app no celular (logo será criado pelo Pedro; entrega descrita em DESIGN §6.1).
- Licença do repositório (para portfólio, ex.: MIT).
- Quando traduzir para inglês: só docs ou docs + UI.

## Glossário

- **Botão:** célula da grade com aparência e uma ação.
- **Página:** conjunto de botões com um tamanho de grade.
- **Ação:** o que o servidor executa no Windows (tipos fechados).
- **Biblioteca:** catálogo de botões prontos (somente leitura) e os seus botões personalizados.
- **Dispositivo:** celular pareado, identificado por token.
- **Revisão (revision):** contador que aumenta a cada mudança de layout; usado para sincronizar e validar o cache.

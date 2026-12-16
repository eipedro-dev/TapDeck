# Tapdeck — PRD (Documento de Requisitos do Produto)

> **Versão:** 0.2 · **Data:** 2026-12-16 · **Idioma:** pt-BR (versão em inglês planejada)
> **Relacionados:** [ARCHITECTURE](./ARCHITECTURE.md) · [DESIGN](./DESIGN.md) · [RULES](./RULES.md) · [TASKS](./TASKS.md)

---

## 1. Visão geral

O **Tapdeck** transforma um smartphone Android (ponto de partida: um Samsung Galaxy A10 sem uso) em um painel de controle personalizável para computadores Windows, com uma experiência semelhante à de um Stream Deck.

O sistema tem quatro partes:

| Parte | O que é | Papel |
|---|---|---|
| **Mobile** (`apps/mobile`) | App Android (React Native + Expo) | Painel de botões. Toca → executa ação no PC. |
| **Web** (`apps/web`) | SPA React (Vite + Tailwind) | Central de configuração: conta, páginas, botões, biblioteca, PCs e celulares. |
| **Nuvem** (`apps/cloud`) | Node.js/NestJS no Render, banco no Turso | Contas, deck e quem é de quem. Entrega a web. Não executa nada. |
| **Programa do PC** (`apps/server`) | Node.js/NestJS rodando no Windows | Copia o deck da conta e executa as ações no Windows. |

A conta e o deck ficam **na nuvem**, e cada pessoa vê só os próprios. **O toque vai do celular direto ao PC, pela rede Wi-Fi local**, sem passar pela internet ([ADR-011](./adr/0011-contas-na-nuvem.md)).

## 2. Problema e oportunidade

- Um Stream Deck físico é caro e há um celular parado em casa.
- Atalhos, mídia, captura de tela e abertura de apps ficam espalhados em teclas e menus.
- Soluções prontas costumam depender de nuvem, assinatura ou não permitem a identidade visual própria.

**Oportunidade:** uma ferramenta segura, para uso próprio e de amigos, que reaproveita hardware e serve como **projeto de portfólio** (integração web + mobile + desktop, tempo real, segurança em rede local, testes e design system).

## 3. Objetivos e não-objetivos

### Objetivos
1. Executar ações no Windows a partir do celular com latência baixa e feedback imediato.
2. Configurar tudo pela central web, com edição visual (drag and drop) e prévia.
3. Dar a cada pessoa a própria conta, com o próprio PC e os próprios celulares, sem um enxergar o outro. Cada celular e cada PC tem um token revogável.
4. Ter identidade visual própria e consistente (Design System).
5. Arquitetura modular e testada desde o início, pronta para crescer.

### Não-objetivos (MVP)
- Executar **comandos/scripts arbitrários** (fica para o futuro, com allowlist).
- Tocar nos botões de fora da rede local: o celular e o PC precisam estar no mesmo Wi-Fi.
- Cadastro aberto ao público: só entra quem recebe um convite.
- iOS, macOS, Linux.
- Edição de botões no celular (o celular só executa e tem configurações locais).
- Macros de múltiplos passos, pastas/subpáginas, sliders (volume absoluto), integração OBS/Spotify.
- Instalador, app de bandeja (system tray), atualização automática e TLS na rede local (ver pós-MVP).

## 4. Usuário e cenários

**Usuário principal:** o próprio desenvolvedor, no PC com Windows e o Galaxy A10 em um suporte na mesa. É também o **administrador**: convida os outros.

**Amigos convidados:** têm o próprio PC com Windows e o próprio Android, e não programam. Instalam tudo pela página "Baixar o app".

| # | Cenário |
|---|---|
| C1 | Durante uma call, toca em **Mudo** e **Volume −** sem sair do app em foco. |
| C2 | Antes de levantar, toca em **Bloquear PC**. |
| C3 | Toca em **Gravar tela** para iniciar/parar uma gravação. |
| C4 | Na web, arrasta **Calculadora** da biblioteca para a grade, troca a cor e o ícone; o celular atualiza na hora. |
| C5 | Troca de celular: escaneia o QR da web no novo e remove o antigo. |
| C6 | O PC reinicia: o celular mostra o último deck como "sem conexão" e reconecta sozinho quando o programa volta. |
| C7 | Convida um amigo: ele cria a conta, baixa o programa e o app, vincula o PC e usa o próprio deck. |
| C8 | A internet cai no meio de uma live: os botões continuam funcionando. |

## 5. Escopo do MVP

**Dentro:**
- Contas por convite, com recuperação de senha.
- Central web completa de configuração (páginas, botões, biblioteca, dispositivos, atividade), online.
- App mobile que exibe a grade, executa ações, mostra status e funciona com cache offline (somente visualização).
- Programa do PC com cópia local do deck, vínculo à conta e executores Windows.
- APK e programa do PC para baixar, gerados automaticamente a cada versão.
- Biblioteca inicial com **65 botões prontos** (§7).
- Tema escuro único, micro animações, vibração opcional e indicadores de status.
- Testes automatizados desde o começo e CI.

**Fora:** tudo listado em "Não-objetivos" e na seção 13.

## 6. Requisitos funcionais

Prioridade: **P0** = MVP obrigatório · **P1** = MVP desejável · **P2** = pós-MVP próximo.

### 6.0 Contas (RF-C)
| ID | Requisito | Prior. |
|---|---|---|
| RF-C01 | Criar conta com nome, e-mail, senha e um convite de uso único. A primeira conta é a do administrador. | P0 |
| RF-C02 | Entrar e sair, na web e no celular. A sessão continua depois de fechar. | P0 |
| RF-C03 | Recuperar a senha por e-mail e trocá-la em Configurações; trocar encerra as outras sessões. | P0 |
| RF-C04 | Administrador cria, lista e cancela convites. | P0 |
| RF-C05 | Cada pessoa vê e edita só o próprio deck, PCs, celulares e atividade. | P0 |
| RF-C06 | Vincular um PC com um código conferido na web; renomear e desvincular. | P0 |
| RF-C07 | Página pública para baixar o APK e o programa do PC, com instruções curtas. | P0 |

### 6.1 Mobile (RF-M)
| ID | Requisito | Prior. |
|---|---|---|
| RF-M01 | Entrar na conta escaneando o QR Code da central web ou com e-mail e senha. | P0 |
| RF-M02 | Exibir a grade da página atual com ícone/imagem, cor e rótulo de cada botão. | P0 |
| RF-M03 | Navegar entre páginas por deslize horizontal, com indicador de página. | P0 |
| RF-M04 | Ao tocar, mostrar micro animação **imediata** e enviar o pedido de execução ao PC. | P0 |
| RF-M05 | Exibir o estado do botão: *executando → sucesso / erro*. | P0 |
| RF-M06 | Exibir status de conexão: *conectado / reconectando / offline*. | P0 |
| RF-M07 | Offline: mostrar o último layout em cache, botões desabilitados, toque não executa nada. | P0 |
| RF-M08 | Atualizar o layout em tempo real quando alterado na web. | P0 |
| RF-M09 | Vibração ao tocar, com opção de ligar/desligar. | P0 |
| RF-M10 | Manter a tela ligada enquanto o painel está aberto (opção). | P1 |
| RF-M11 | Escolher o PC (automático se houver um só), trocar de PC e sair da conta. | P0 |

### 6.2 Web (RF-W)
| ID | Requisito | Prior. |
|---|---|---|
| RF-W01 · RF-W02 | Substituídos por RF-C01 a RF-C03: o PIN saiu com a central local. | — |
| RF-W03 | Páginas: criar, renomear, reordenar, excluir; tamanho da grade com **mínimo 2×3** e máximo configurável. | P0 |
| RF-W04 | Editor visual: adicionar, mover/trocar (drag and drop) e remover botões na grade. | P0 |
| RF-W05 | Editar botão: rótulo, **ícone** (set embutido) ou **imagem** (upload), **cor** e ação. | P0 |
| RF-W06 | Biblioteca com os 65 botões iniciais (§7), favoritos e botões personalizados; adicionar à grade por arrastar ou clique. | P0 |
| RF-W07 | Criar botão personalizado a partir dos tipos: atalho de teclado, abrir app, abrir URL, mídia, sistema. | P0 |
| RF-W08 | Celulares: gerar o QR de entrada (expira em 2 min, uso único); listar (nome, última conexão, online/offline); renomear; remover. | P0 |
| RF-W09 | Atividade: lista das últimas ações executadas (dispositivo, botão, resultado, duração). | P1 |
| RF-W10 | Prévia de como a página aparece no celular. | P1 |
| RF-W11 | Retirado: "Testar agora" exigiria que a nuvem mandasse o PC executar. O teste é no celular. | — |
| RF-W12 | Alterações refletidas em tempo real no celular e em outras abas. | P0 |
| RF-W13 | Exportar e importar o deck (JSON). | P0 |

### 6.3 Programa do PC (RF-S)
| ID | Requisito | Prior. |
|---|---|---|
| RF-S01 | Guardar em SQLite uma cópia do deck da conta e continuar funcionando sem internet. | P0 |
| RF-S02 | Entregar o deck e receber os toques na rede local. | P0 |
| RF-S03 | Executar ações no Windows por um **catálogo fechado** de tipos. | P0 |
| RF-S04 | Aceitar só os celulares da conta dona do PC, com revogação imediata. | P0 |
| RF-S05 | Retirado: quem entrega a web é a nuvem. | — |
| RF-S06 | Contar os toques à conta (30 dias), mesmo depois de uma queda. | P1 |
| RF-S07 | Informar à conta o endereço do PC na rede, e de novo se ele mudar. | P0 |
| RF-S08 | Aceitar conexões apenas de IPs de rede privada e loopback. | P0 |

## 7. Biblioteca inicial (65 botões)

A biblioteca fica no banco. Os itens abaixo são os padrões: a nuvem os atualiza a cada início a partir de `packages/shared/src/default-library.ts`, e eles não podem ser editados nem excluídos. Os botões personalizados e os favoritos também ficam no banco e nunca são tocados por essa atualização.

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
| 41 | Salvar clipe | Jogos e streaming | `hotkey: Alt+F10` |
| 42 | OBS: cena 1 | Jogos e streaming | `hotkey: F13` |
| 43 | OBS: cena 2 | Jogos e streaming | `hotkey: F14` |
| 44 | OBS: cena 3 | Jogos e streaming | `hotkey: F15` |
| 45 | OBS: cena 4 | Jogos e streaming | `hotkey: F16` |
| 46 | OBS: cena 5 | Jogos e streaming | `hotkey: F17` |
| 47 | OBS: iniciar/parar live | Jogos e streaming | `hotkey: F18` |
| 48 | OBS: gravação | Jogos e streaming | `hotkey: F19` |
| 49 | OBS: salvar replay | Jogos e streaming | `hotkey: F21` |
| 50 | OBS: mutar microfone | Jogos e streaming | `hotkey: F22` |
| 51 | OBS: mutar áudio do PC | Jogos e streaming | `hotkey: F23` |
| 52 | OBS: transição | Jogos e streaming | `hotkey: F24` |
| 53 | Discord: mutar mic | Jogos e streaming | `hotkey: Ctrl+F13` |
| 54 | Discord: ensurdecer | Jogos e streaming | `hotkey: Ctrl+F14` |
| 55 | YouTube Studio | Jogos e streaming | `open_url: https://studio.youtube.com` |
| 56 | Painel da Twitch | Jogos e streaming | `open_url: https://dashboard.twitch.tv` |
| 57 | Abrir site | Navegação | `open_url` (modelo: pede o dado ao adicionar) |
| 58 | Nova guia | Navegação | `hotkey: Ctrl+T` |
| 59 | Reabrir guia | Navegação | `hotkey: Ctrl+Shift+T` |
| 60 | Copiar | Navegação | `hotkey: Ctrl+C` |
| 61 | Colar | Navegação | `hotkey: Ctrl+V` |
| 62 | Desfazer | Navegação | `hotkey: Ctrl+Z` |
| 63 | Refazer | Navegação | `hotkey: Ctrl+Y` |
| 64 | Emojis | Navegação | `hotkey: Win+Period` |
| 65 | Cronômetro | Navegação | `open_app: Microsoft.WindowsAlarms_8wekyb3d8bbwe!App` |

Observações:

- **Volume:** cada toque muda 2%, o passo do Windows.
- **Gravar tela** e **Game Bar** dependem de a Xbox Game Bar estar habilitada.
- **Suspender:** com a hibernação ativa, o Windows pode hibernar.
- **OBS e Discord:** estes botões só enviam um atalho, e o programa precisa ter o mesmo atalho configurado. Os que usam F13 a F24 não conflitam com nada, porque os teclados comuns não têm essas teclas. Para configurar, clique no campo do atalho dentro do programa e toque no botão no celular (passo a passo no README).
- **OBS: salvar replay** precisa do Replay Buffer ligado, e **OBS: transição** é usada no Modo Estúdio.
- **Salvar clipe** segue a mesma ideia, com o atalho do app da NVIDIA (Alt+F10).
- **Aplicativos** abrem se estiverem instalados. Se não, o toque avisa que não funcionou.

Desligar/Reiniciar ficam de fora do MVP por serem destrutivos; entrarão depois com confirmação (segurar para confirmar). Inserir texto também fica de fora: não existe no catálogo fechado de ações.

## 8. Requisitos não funcionais

| ID | Categoria | Requisito (metas a validar no aparelho) |
|---|---|---|
| RNF-01 | Desempenho | Feedback visual local < 100 ms após o toque. |
| RNF-02 | Desempenho | Latência toque → ação no PC: p95 ≤ 250 ms em Wi-Fi local. |
| RNF-03 | Desempenho | Animações a 60 fps no Galaxy A10 (hardware modesto). |
| RNF-04 | Desempenho | Abertura do app (cold start) ≤ 3 s até a grade em cache. |
| RNF-05 | Segurança | Cliente nunca envia comandos; só o ID do botão. A nuvem não tem como mandar executar. Detalhes em ARCHITECTURE §9. |
| RNF-06 | Segurança | Senhas com Argon2id; tokens só como hash na nuvem e em armazenamento seguro no celular. HTTPS obrigatório fora da rede local. |
| RNF-07 | Confiabilidade | Reconexão automática com backoff. Com a nuvem fora do ar, os toques continuam. |
| RNF-08 | Usabilidade | Alvo de toque ≥ 48 dp; contraste conforme DESIGN §7. |
| RNF-09 | Compatibilidade | Windows 10/11 (alvo principal: 11); Android do A10 (validar versão); Chrome/Edge/Firefox recentes. |
| RNF-10 | Privacidade | Na nuvem, só o necessário: nome, e-mail, hash da senha, deck, PCs, celulares e 30 dias de toques. Sem telemetria e sem terceiros além da hospedagem. |
| RNF-11 | Qualidade | Testes unitários, integração, componentes e E2E; CI obrigatório. |
| RNF-12 | Manutenibilidade | Contratos únicos em `packages/shared`; código específico do Windows isolado em um adapter. |
| RNF-13 | i18n | UI em pt-BR, com textos centralizados para facilitar o inglês. |

## 9. Fluxos principais

**Entrar no grupo:** o administrador cria um convite → o amigo abre o link e cria a conta → baixa o programa do PC e o app.

**Vincular o PC:** o programa abre a web com um código → a pessoa confere e aceita → o PC copia o deck.

**Entrar no celular:** Web › Dispositivos › "Conectar celular" → QR com um código único → o app escaneia, entra na conta e conecta ao PC. Ou e-mail e senha.

**Executar botão:** toque → animação local → pedido ao PC, pelo Wi-Fi → o programa confere o token, busca a ação na cópia do deck e executa → resposta *ok/erro* → estado de sucesso/erro no botão → registro na atividade.

**Editar layout:** Web altera → a nuvem valida e grava (revisão +1) → avisa os PCs da conta → cada PC copia o deck e avisa o celular, que redesenha.

**Offline:** perda de conexão → status "offline", botões desabilitados, layout em cache → reconexão automática → status volta a "conectado".

## 10. Métricas de sucesso

- Demo ponta a ponta funcionando no Galaxy A10 + Windows (vídeo/GIF no README).
- Latência p95 dentro da meta, medida e documentada.
- CI verde; cobertura mínima definida em RULES §9.
- Os 65 botões validados manualmente no Windows (checklist em TASKS).
- Um amigo cria a conta, instala tudo e executa uma ação sem ajuda além da página de download.
- Documentação completa (PRD, ARCHITECTURE, DESIGN, RULES, TASKS, PUBLICAR e README) e ADRs registrados.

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
| A nuvem grátis dorme após 15 min e leva até 1 min para acordar | Web lenta na primeira abertura | Um PC ligado a mantém acordada; as telas explicam a espera; os toques não dependem dela. |
| Os limites grátis do Render e do Turso podem mudar | A web pode parar | O banco roda em arquivo comum: dá para mudar de hospedagem. |
| Windows e Android avisam que o programa é desconhecido | O amigo desiste de instalar | Passo a passo em `/baixar`. |
| Alguém invade a nuvem | Decks alterados | Ela não executa nada; o PC confere cada ação no catálogo fechado. |

## 12. Premissas (confirmar)

- **P-01 (decidida):** a grade de uma página nova é de **4 colunas × 3 linhas (12 botões)**, a mesma do painel do celular em paisagem.
- **P-02:** No MVP o celular não edita botões; só executa e tem configurações locais (vibração, indicador de status, trocar de PC).
- **P-03 (validada):** NestJS, Drizzle + better-sqlite3 e pnpm workspaces (ver ARCHITECTURE).
- **P-04:** Código, commits e testes em inglês; documentação e UI em português.
- **P-05:** O programa do PC roda na sessão do usuário (não como serviço do Windows).
- **P-06:** Limite máximo de grade sugerido: 8 colunas × 12 linhas.

## 13. Pós-MVP (ordem sugerida)

1. App de bandeja + inicialização com o Windows (Electron ou Tauri) e atualização automática.
2. TLS na rede local, com certificado autoassinado e *pinning*.
3. Edição de botões pelo celular.
4. Volume absoluto/sliders, integração OBS WebSocket, integração com player de mídia.
5. Pastas/subpáginas e macros de múltiplos passos.
6. Comando personalizado com allowlist e confirmação.
7. Desfazer e refazer; decks diferentes por PC.
8. Confirmação de e-mail e entrada com o Google.
9. Versão em inglês (docs + UI).
10. Toque pela internet.
11. Adapters para macOS/Linux.

## 14. Questões em aberto

- Licença do repositório (para portfólio, ex.: MIT).
- Quando traduzir para inglês: só docs ou docs + UI.

## Glossário

- **Botão:** célula da grade com aparência e uma ação.
- **Página:** conjunto de botões com um tamanho de grade.
- **Ação:** o que o programa do PC executa no Windows (tipos fechados).
- **Biblioteca:** catálogo de botões prontos (somente leitura) e os seus botões personalizados.
- **Conta:** uma pessoa, com um deck, os próprios PCs e os próprios celulares.
- **Convite:** link de uso único que cria uma conta. Só o administrador gera.
- **PC vinculado:** computador autorizado pela conta, identificado por token.
- **Dispositivo:** celular que entrou na conta, identificado por token.
- **Revisão (revision):** contador que aumenta a cada mudança de layout; usado para sincronizar e validar o cache.

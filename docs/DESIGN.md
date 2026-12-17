# Tapdeck — Design (DESIGN)

> **Versão:** 0.1 (rascunho) · **Data:** 2026-12-02
> **Base:** imagem `Design_System.png` (paleta + tipografia). O que **não** está nela vem marcado como **PROPOSTA** e precisa de aprovação (ver §13).
> **Relacionados:** [PRD](./PRD.md) · [ARCHITECTURE](./ARCHITECTURE.md) · [RULES](./RULES.md) · [TASKS](./TASKS.md)

---

## 1. Princípios

1. **Escuro e focado:** fundo quase preto, laranja só onde importa (ação, foco, marca).
2. **Toque primeiro:** alvos grandes, resposta imediata, nada de efeito que atrase o dedo.
3. **Leve para o A10:** movimento por `transform`/`opacity`, sem blur e sem sombras pesadas.
4. **Uma família, hierarquia clara:** Jost em toda a interface; mono só para código.
5. **Estado sempre visível:** conexão e execução nunca dependem só de cor.

## 2. Cores

### 2.1 Paleta do Design System

| Token | Nome no DS | HEX | Uso |
|---|---|---|---|
| `color-brand` | Branding Orange | `#E85002` | Ação primária, foco, seleção, marca. |
| `color-bg` | Primary | `#0A0A0A` | Fundo de telas. |
| `color-white` | White | `#F9F9F9` | Texto principal e ícones. |
| `color-gray-100` | Light Gray | `#A7A7A7` | Texto secundário, metadados. |
| `color-gray-500` | Gray | `#646464` | Texto desabilitado, ícones inativos. |
| `color-gray-700` | Dark Gray | `#333333` | Bordas, divisores, fundo padrão de botão. |

### 2.2 Gradiente de marca (único)

Direção esquerda → direita, na ordem **visual** da imagem: `#D9C3AB` → `#F16001` → `#C10801` → `#000000`.

> ⚠️ Na imagem do DS os rótulos "Color 1–4" aparecem na ordem inversa da cor exibida (Color 1 = `#000000`, mas a ponta esquerda do gradiente é bege). Este documento segue **o que se vê** no gradiente. Confirmar a ordem e as posições dos stops no Figma.

```css
--gradient-brand: linear-gradient(90deg, #D9C3AB 0%, #F16001 33%, #C10801 66%, #000000 100%);
/* stops distribuídos por igual até confirmar as posições reais */
```

Uso do gradiente (reservado, para continuar "único"): indicador de página ativa, anel/varredura do estado *executando*, linha de marca no cabeçalho da web, splash/tela de entrada. **Não** usar em texto corrido.

Fundo de botão: permitido quando o botão tem `gradient: true` (no lugar da cor). Na célula ele corre na diagonal, do preto (canto superior esquerdo) ao bege (canto inferior direito), com o laranja em 92% para o nome em branco manter ≥ 3:1. É estático, nunca animado.

### 2.3 Extensões — PROPOSTA (não existem no DS)

| Token | HEX | Para quê |
|---|---|---|
| `color-surface` | `#141414` | Cartões e painéis sobre o fundo. |
| `color-surface-raised` | `#1C1C1C` | Modais, inspetor, menus. |
| `color-error` | `#C10801` | Erro (já existe no gradiente). |
| `color-success` | `#34B26B` | Sucesso de execução e "conectado". |

Sem aprovação do verde, o sucesso usa ícone de check em branco + texto, sem cor nova.

### 2.3.1 Cor do botão do usuário
- Sugestões (swatches): paleta do DS (laranja, cinzas, branco) + campo HEX livre.
- Cor do **rótulo**: preto ou branco, à escolha da pessoa (`labelColor`); a web avisa quando o contraste fica abaixo de 3:1. Sem escolha, vale a automática, abaixo.
- Cor do **rótulo/ícone** automática por luminância da cor escolhida: claro sobre fundo escuro, `#0A0A0A` sobre fundo claro (inclui o laranja, ver §7).
- Cor padrão de um botão novo: `color-gray-700` com ícone branco.

### 2.4 Contraste (valores aproximados; conferir com ferramenta)

| Combinação | Razão | Uso permitido |
|---|---|---|
| `#F9F9F9` sobre `#0A0A0A` | ≈ 18:1 | Qualquer texto. |
| `#A7A7A7` sobre `#0A0A0A` | ≈ 8:1 | Qualquer texto. |
| `#E85002` sobre `#0A0A0A` | ≈ 5:1 | Texto/ícone em laranja. |
| `#0A0A0A` sobre `#E85002` | ≈ 5:1 | Texto pequeno sobre laranja. |
| `#F9F9F9` sobre `#E85002` | ≈ 3,6:1 | Só ícones e texto **grande/semibold** (≥ 18 px). Não usar em 12–14 px. |
| `#646464` sobre `#0A0A0A` | ≈ 3,3:1 | Apenas desabilitado/decorativo. |
| `#333333` sobre `#0A0A0A` | ≈ 1,6:1 | Apenas bordas/superfícies, nunca texto. |

## 3. Tipografia

- **Jost:** toda a interface (texto e títulos).
- **JetBrains Mono:** apenas conteúdo de código — IP:porta, IDs, códigos de vínculo, logs, atalhos exibidos como dado. **Nunca** como estilo de rótulo.

| Papel | Tamanho | Peso | Altura da linha | Token |
|---|---|---|---|---|
| Título de página | 24 px | 600 | 1,25 | `text-page-title` |
| Título de seção | 18 px | 600 | 1,3 | `text-section-title` |
| Corpo | 14 px | 400 | 1,5 | `text-body` |
| Secundário / Metadados | 13 px | 400 | 1,45 | `text-secondary` |
| Legenda | 12 px | 400 | 1,4 | `text-caption` |
| Indicador grande (KPI) | 32 px | 700 | 1,1 | `text-kpi` |

- Rótulo de botão na grade: `text-caption`; se a legibilidade no A10 for insuficiente, testar peso 600 (peso já usado nos títulos) — validar no aparelho.
- KPI: usado em Atividade (ex.: ações hoje, latência média).
- Carregamento: Jost e JetBrains Mono embutidos no app (mobile) e via pacote local (web); fallback `system-ui` / `ui-monospace`.

## 4. Espaçamento, forma e elevação — PROPOSTA

- Escala de 4 pt: `4, 8, 12, 16, 24, 32, 48`.
- Raios (observados nos cartões do DS, confirmar): `sm 8`, `md 12`, `lg 20`.
- Margem lateral de tela: 16. Espaço entre botões da grade: 12 (8 se ≥ 5 colunas).
- Elevação por **cor de superfície**, não por sombra (economiza GPU no A10).
- Borda padrão: 1 px `color-gray-700`.

## 5. Movimento e feedback

| Evento | Animação | Duração | Observação |
|---|---|---|---|
| Toque (pressionar) | escala 1 → 0,95 + borda laranja | 80 ms | Imediata, antes de qualquer resposta do servidor. |
| Soltar | volta a 1 (spring curta) | ~160 ms | |
| Executando | anel com gradiente girando/varrendo ao redor do botão | enquanto durar | Aparece só se passar de ~150 ms. |
| Sucesso | flash curto + ícone de check | 240 ms | Volta ao estado normal. |
| Erro | tremida horizontal + borda `color-error` | 280 ms | Ícone de alerta; mensagem curta. |
| Troca de página | deslize horizontal | 200 ms | |
| Offline | botões a 40% de opacidade | 200 ms | |

- **Vibração** (mobile): pulso curto no toque; ligada/desligada em Configurações; erro pode ter pulso duplo.
- Respeitar "reduzir movimento": trocar animações por mudança de cor/opacidade instantânea.
- Web: transições 120–200 ms, easing padrão; sem animações decorativas longas.

## 6. Ícones e imagens

- **Biblioteca de ícones: [Reicon](https://reicon.dev/icons)** — mais de 2.600 ícones SVG desenhados em grade 24×24, pesos *Outline* e *Filled*, licença MIT (uso pessoal e comercial, sem atribuição).
- Pacotes: `reicon-react` (web) e `reicon-react-native` (mobile). Conferir na instalação a API do pacote React Native e se ele depende de `react-native-svg`; o spike S4 mede o custo no A10.
- Tamanho: 28 dp nos botões da grade (célula ≥ 48 dp); 20–24 px na interface web.
- Pesos: **Outline** é o padrão (botões, navegação, ações); **Filled** para estado ativo/selecionado (item atual do menu, seleção no editor) e para o check de sucesso. Regra única, aplicada de forma consistente.
- Traço: o original do Reicon nos botões do deck, sem `strokeWidth`, para a web e o celular mostrarem o mesmo desenho.
- Cor: sempre herdada de token (`currentColor`); nunca hex solto.
- **Registro curado de ícones.** O seletor de ícone do botão **não** expõe os 2.600+ ícones. Um arquivo `icon-registry` em `packages/shared` lista só os **nomes** (~150–250 ícones úteis: mídia, sistema, janelas, apps, edição, rede, captura). Cada app mapeia nome → componente. Motivos: os pacotes são *tree-shakeable* (só funciona importando por nome), o bundle do mobile precisa ficar leve no A10 e a busca na web fica relevante. O banco guarda só o nome (`icon_ref`); nome fora do registro cai num ícone padrão. Um teste de paridade garante que todo nome do registro existe nos mapas da web e do mobile. Ampliar o registro depois é trivial.
- **Logotipos:** 19 marcas (Chrome, Spotify, Discord...) usam o logotipo oficial em vez de um ícone Reicon. A fonte é `apps/web/public/assets/icons`; `pnpm build:brand-icons` gera as versões de 192 px do celular (o `pnpm dev:mobile` já roda esse comando), e um teste avisa se faltar alguma. O botão fica com fundo sólido `#191919`, sem gradiente, para preservar a marca; nos botões da biblioteca esse fundo é fixo. Trocar o logotipo por outro ícone libera a cor.
- Imagem personalizada: PNG/JPG/WebP convertida para **256×256 WebP**, ≤ 1 MB; exibida com `cover` e raio do botão. SVG fora do MVP.
- Logo/ícone do app: ver §6.1.

### 6.1 Logo e identidade do app

O símbolo é o `apps/web/public/favicon.svg`. O ícone do app e a abertura são gerados a partir dele com `node scripts/build-app-icon.mjs`. Nas telas sem o símbolo, o nome aparece em Jost 600.

| Entrega | Formato / observação |
|---|---|
| Símbolo e wordmark | SVG de origem. Sugestão: wordmark em Jost para casar com o Design System; gradiente de marca permitido no símbolo. |
| Ícone do app Android | Ícone adaptativo: primeiro plano com o símbolo dentro da **zona segura central** (cerca de 2/3 do canvas) sobre fundo `#0A0A0A` ou laranja; versão **monocromática** (ícones temáticos do Android) e PNG 1024×1024. |
| Splash | Símbolo sobre `#0A0A0A`. |
| Web | Favicon SVG (+ PNG 32 e 180), símbolo no cabeçalho, imagem de capa para o README (opcional). |
| Teste | Conferir legibilidade em 48 px e como ícone no launcher do A10. |
| Local | `apps/web/public/favicon.svg` é a fonte única. |

## 7. Componentes

### 7.1 `DeckButton` (célula da grade)
- Ocupa a célula toda (retangular em paisagem), raio `md`, preenchimento = cor do botão ou gradiente de marca (§2.2), número da posição em JetBrains Mono no canto superior esquerdo, ícone/imagem centralizado e rótulo embaixo (máx. 2 linhas, ellipsis).
- Alvo ≥ 48 dp (na prática bem maior no A10).
- Estados: `idle`, `pressed`, `executing`, `success`, `error`, `disabled` (offline), e na web `selected`, `drop-target`, `dragging`.
- **Ligado** (mobile): contorno laranja de 3 px, separado do fundo por 2 px de `bg` para aparecer também sobre o gradiente. Só nos botões da biblioteca que ligam e desligam algo: som, gravação, live e microfone/áudio do OBS e do Discord. O leitor de tela diz “selecionado”. Sem conexão, o contorno some.
- Imagem de fundo: rótulo com escurecimento sutil por baixo para garantir contraste.

### 7.2 Status
- **Pílula de conexão** (mobile, topo): ponto + texto — *Conectado* (verde proposto ou check), *Reconectando…* (laranja pulsando devagar), *Sem conexão com o PC* (cinza + ícone). Nunca só cor.
- Web: indicador de dispositivo online/offline na lista, com texto.

### 7.3 Indicador de página
Pontos; o ativo usa o gradiente de marca.

### 7.4 Botões de interface (web)
- **Primário:** fundo `#E85002`, texto `#0A0A0A` (14 px/600) — evita o problema de contraste do branco sobre laranja.
- **Secundário:** borda `gray-700`, texto branco. **Fantasma:** só texto. **Destrutivo:** borda/ texto `color-error`.
- Foco visível: anel de 2 px laranja com 2 px de offset.

### 7.5 Campos, diálogos, toasts, vazio
- Input: fundo `surface`, borda `gray-700`, foco laranja, mensagem de erro abaixo em `color-error` + ícone.
- Modal/sheet: `surface-raised`, raio `lg`.
- Toast: canto inferior, 4 s, com ação "Desfazer" quando fizer sentido.
- Estados vazios: ícone + frase curta + ação principal.

### 7.6 QR de entrada do celular
Cartão `surface-raised`; QR em fundo branco (contraste necessário para leitura) com margem de silêncio; abaixo, contagem regressiva de 2 min.

## 8. Telas — Mobile

Orientação travada em **paisagem**.

```
┌────────────────────────────────────────────────────┐
│ Tapdeck │ Principal        ● Conectado PC-PEDRO ⌔ │  ← página + pílula de status
│ ┌──────────┬──────────┬──────────┬──────────┐      │
│ │01 Chrome │02 Discord│03 Spotify│04 Steam  │      │
│ ├──────────┼──────────┼──────────┼──────────┤      │  grade 4×3 por página, mín. 2×3
│ │   ...    │   ...    │   ...    │   ...    │      │
│ └──────────┴──────────┴──────────┴──────────┘      │
│ Pronto para enviar      ● ○         Configurações  │  ← indicador de páginas
└────────────────────────────────────────────────────┘
```

| Tela | Conteúdo |
|---|---|
| **Entrar** | Escanear o QR Code (ação principal) ou e-mail e senha, com o erro logo abaixo do campo. |
| **Câmera** | Visor com moldura laranja; permissão negada, QR inválido, expirado e "sem internet". |
| **Conexão** | Os PCs da conta, com *Ligado* ou *Desligado*. Com um só, o app entra direto nele. Sem nenhum, explica como vincular. |
| **Painel** | Grade em modo imersivo, pager horizontal, pílula de status, offline com layout em cache. |
| **Configurações** (gesto discreto ou ícone no cabeçalho) | Vibração (liga/desliga), indicador de status (desligado, some só enquanto conectado), nome do PC e da conta, "Trocar de PC", "Sair da conta" (com confirmação), versão. Manter a tela ligada: planejado. |

## 9. Telas — Web

```
┌────────────────────────────────────────────────────────────────┐
│ Tapdeck     Painel · Biblioteca · Dispositivos · Atividade     │
├──────────────┬───────────────────────────────┬─────────────────┤
│ Páginas      │  "Principal"  4×3             │ Inspetor        │
│ ▸ Principal  │  ┌──┬──┬──┬──┐                │ Rótulo [      ] │
│   Mídia      │  │  │  │  │  │  arrastar      │ Ícone / Imagem  │
│   + Nova     │  └──┴──┴──┴──┘  para trocar   │ Cor  ● ● ● ●    │
│ Biblioteca ▾ │  [Prévia do celular]          │ Ação [        ] │
│ (65 botões)  │                               │                 │
└──────────────┴───────────────────────────────┴─────────────────┘
```

| Tela | Conteúdo |
|---|---|
| **Entrar, Cadastro, Recuperar, Nova senha** | Cartão central sobre `#0A0A0A`, um assunto por tela. Erros genéricos: nunca dizem se o e-mail existe. |
| **Vincular** | O código grande, em mono, igual ao da janela do PC, o nome do PC e "É o meu PC, vincular". |
| **Baixar** | Dois cartões, PC e celular, com o botão e quatro passos cada. Pública. |
| **Painel (editor)** | Lista de páginas, grade editável (dnd-kit), biblioteca lateral, inspetor, prévia do celular. |
| **Biblioteca** | Cartões por categoria, busca, "Adicionar à página". |
| **Dispositivos** | PCs e celulares da conta, com status; "Conectar celular" (QR), renomear, desvincular e remover com confirmação. |
| **Atividade** | KPIs (`text-kpi`) e tabela de ações com resultado e duração; IDs em mono. |
| **Configurações** | Conta, trocar senha, convites (administrador), exportar e importar o deck. |

## 10. Acessibilidade

- Alvos de toque ≥ 48 dp; navegação por teclado completa na web, inclusive arrastar/soltar (sensor de teclado do dnd-kit).
- `accessibilityLabel`/`aria-label` em todo botão da grade ("Volume mais, botão").
- Regiões `aria-live="polite"` para status de conexão e resultado de ações.
- Reduzir movimento respeitado; status com ícone + texto, nunca só cor.
- Texto sobre laranja segue a tabela de contraste (§2.4).

## 11. Tom e microcopy (pt-BR)

| Situação | Texto |
|---|---|
| Conectado | "Conectado" |
| Reconectando | "Reconectando…" |
| Offline | "Sem conexão com o PC" |
| Erro ao executar | "Não foi possível executar. Tente de novo." |
| Câmera | "Aponte a câmera para o QR Code exibido na central web." |
| QR expirado | "Este código expirou. Gere um novo na central web." |
| Revogar | "Revogar este dispositivo? Ele perderá o acesso imediatamente." |
| Vazio (página) | "Nenhum botão aqui ainda. Arraste um da biblioteca." |

Voz: direta, curta, sem jargão técnico na interface do celular.

## 12. Tokens — implementação

Fonte única em `packages/design-tokens`, exportada como objeto TS (mobile/web) e CSS variables (web/Tailwind):

```ts
export const colors = {
  brand: '#E85002',
  bg: '#0A0A0A',
  white: '#F9F9F9',
  gray100: '#A7A7A7',
  gray500: '#646464',
  gray700: '#333333',
  // PROPOSTA — aguardando aprovação
  surface: '#141414',
  surfaceRaised: '#1C1C1C',
  error: '#C10801',
  success: '#34B26B',
} as const;

export const gradientBrand = ['#D9C3AB', '#F16001', '#C10801', '#000000'] as const;

export const text = {
  pageTitle:    { size: 24, weight: 600, lineHeight: 1.25 },
  sectionTitle: { size: 18, weight: 600, lineHeight: 1.3 },
  body:         { size: 14, weight: 400, lineHeight: 1.5 },
  secondary:    { size: 13, weight: 400, lineHeight: 1.45 },
  caption:      { size: 12, weight: 400, lineHeight: 1.4 },
  kpi:          { size: 32, weight: 700, lineHeight: 1.1 },
} as const;

export const space = [0, 4, 8, 12, 16, 24, 32, 48] as const;
export const radius = { sm: 8, md: 12, lg: 20 } as const;
export const motion = { pressIn: 80, pressOut: 160, success: 240, error: 280, page: 200 } as const;
```

Tailwind (web) lê esses tokens no `tailwind.config`; no mobile, `StyleSheet` importa o mesmo objeto.

## 13. Lacunas do Design System (para decidir)

1. Superfícies intermediárias (`surface`, `surface-raised`) — propostas na §2.3.
2. Cores semânticas de erro/sucesso — propostas; o DS só tem o vermelho do gradiente.
3. Posição e ordem exata dos stops do gradiente (inconsistência de rótulos na imagem).
4. Raios, espaçamentos e elevação — inferidos da imagem.
5. Logo, ícone do app (Android) e splash: **decididos** (§6.1).
6. Biblioteca de ícones: **Reicon (decidido)**. Pendente: fechar o registro curado (§6) e confirmar o pacote React Native.
7. Peso do rótulo dos botões da grade (400 do DS vs 600 se a legibilidade pedir).

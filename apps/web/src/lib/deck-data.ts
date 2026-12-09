import { isKnownBrand } from "./brand-icons";
import { contrastRatio } from "./color";

export const DECK_COLUMNS = 4;
export const DECK_ROWS = 3;
export const DECK_SLOTS = DECK_COLUMNS * DECK_ROWS;

export const ACTION_TYPES = [
  "Abrir aplicativo",
  "Atalho de teclado",
  "Controle de mídia",
  "Abrir site",
  "Comando do sistema",
  "Inserir texto",
] as const;

export type ActionType = (typeof ACTION_TYPES)[number];
export type Category =
  | "Aplicativos e produtividade"
  | "Áudio e sistema"
  | "Jogos e streaming"
  | "Navegação e utilidades";

export type LabelColor = "black" | "white";

export interface DeckItem {
  id: string;
  templateId: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  actionType: ActionType;
  actionConfig: string;
  category: Category;
  brand?: string | undefined;
  gradient?: boolean | undefined;
  custom?: boolean | undefined;
  /** Cor do nome exibido no botão. Sem valor, é escolhida pelo contraste com o fundo. */
  labelColor?: LabelColor | undefined;
}

export interface DeckPage {
  id: string;
  name: string;
  slots: Array<DeckItem | null>;
}

export interface ActivityItem {
  id: string;
  label: string;
  detail: string;
  time: string;
  icon: string;
}

export const CATEGORIES: Array<{ name: Category; short: string }> = [
  { name: "Aplicativos e produtividade", short: "Aplicativos" },
  { name: "Áudio e sistema", short: "Áudio e sistema" },
  { name: "Jogos e streaming", short: "Jogos e streaming" },
  { name: "Navegação e utilidades", short: "Navegação" },
];

const neutral = "#191919";
const orange = "#E85002";

function template(
  id: string,
  name: string,
  description: string,
  category: Category,
  icon: string,
  actionType: ActionType,
  actionConfig: string,
  options: { brand?: string; color?: string } = {},
): DeckItem {
  return {
    id,
    templateId: id,
    name,
    description,
    category,
    icon,
    actionType,
    actionConfig,
    color: options.color ?? (options.brand ? neutral : orange),
    brand: options.brand,
    gradient: !options.brand,
  };
}

export const LIBRARY: DeckItem[] = [
  template(
    "chrome",
    "Google Chrome",
    "Abrir o navegador Google Chrome",
    "Aplicativos e produtividade",
    "Globe2",
    "Abrir aplicativo",
    "chrome.exe",
    { brand: "googlechrome" },
  ),
  template(
  "valorant",
  "VALORANT",
  "Abrir o VALORANT",
  "Jogos e streaming",
  "Gamepad2",
  "Abrir aplicativo",
  "RiotClientServices.exe",
  { brand: "valorant" },
),
  template(
    "spotify",
    "Spotify",
    "Abrir sua música e playlists",
    "Aplicativos e produtividade",
    "Music2",
    "Abrir aplicativo",
    "spotify.exe",
    { brand: "spotify" },
  ),
  template(
    "notion",
    "Notion",
    "Abrir notas e espaços de trabalho",
    "Aplicativos e produtividade",
    "NotebookPen",
    "Abrir aplicativo",
    "notion.exe",
    { brand: "notion" },
  ),
  template(
    "slack",
    "Slack",
    "Abrir seus canais de trabalho",
    "Aplicativos e produtividade",
    "MessagesSquare",
    "Abrir aplicativo",
    "slack.exe",
    { brand: "slack" },
  ),
  template(
    "discord",
    "Discord",
    "Entrar nas suas conversas e chamadas",
    "Aplicativos e produtividade",
    "MessageCircle",
    "Abrir aplicativo",
    "discord.exe",
    { brand: "discord" },
  ),
  template(
    "figma",
    "Figma",
    "Abrir seus arquivos de design",
    "Aplicativos e produtividade",
    "PenTool",
    "Abrir aplicativo",
    "figma.exe",
    { brand: "figma" },
  ),
  template(
    "word",
    "Microsoft Word",
    "Criar ou continuar um documento",
    "Aplicativos e produtividade",
    "FileText",
    "Abrir aplicativo",
    "winword.exe",
    { brand: "microsoftword" },
  ),
  template(
    "excel",
    "Microsoft Excel",
    "Abrir planilhas e tabelas",
    "Aplicativos e produtividade",
    "Table2",
    "Abrir aplicativo",
    "excel.exe",
    { brand: "microsoftexcel" },
  ),
  template(
    "powerpoint",
    "PowerPoint",
    "Abrir uma apresentação",
    "Aplicativos e produtividade",
    "Presentation",
    "Abrir aplicativo",
    "powerpnt.exe",
    { brand: "microsoftpowerpoint" },
  ),
  template(
    "whatsapp",
    "WhatsApp",
    "Abrir suas mensagens",
    "Aplicativos e produtividade",
    "MessageSquare",
    "Abrir aplicativo",
    "whatsapp.exe",
    { brand: "whatsapp" },
  ),
  template(
    "vscode",
    "Visual Studio Code",
    "Abrir o editor de código",
    "Aplicativos e produtividade",
    "Code2",
    "Abrir aplicativo",
    "code.exe",
    { brand: "visualstudiocode" },
  ),
  template(
    "github",
    "GitHub",
    "Abrir seus repositórios",
    "Aplicativos e produtividade",
    "Github",
    "Abrir site",
    "https://github.com",
    { brand: "github" },
  ),
  template(
    "docker",
    "Docker Desktop",
    "Abrir seus containers",
    "Aplicativos e produtividade",
    "Container",
    "Abrir aplicativo",
    "docker desktop.exe",
    { brand: "docker" },
  ),

  template(
    "volume-up",
    "Aumentar volume",
    "Aumenta o volume principal do Windows",
    "Áudio e sistema",
    "Volume2",
    "Atalho de teclado",
    "Volume Up",
  ),
  template(
    "volume-down",
    "Diminuir volume",
    "Diminui o volume principal do Windows",
    "Áudio e sistema",
    "Volume1",
    "Atalho de teclado",
    "Volume Down",
  ),
  template(
    "mute",
    "Silenciar",
    "Ativa ou desativa o som do sistema",
    "Áudio e sistema",
    "VolumeX",
    "Atalho de teclado",
    "Volume Mute",
  ),
  template(
    "play-pause",
    "Reproduzir / Pausar",
    "Controla a mídia que está tocando",
    "Áudio e sistema",
    "PlayPause",
    "Controle de mídia",
    "Play / Pause",
  ),
  template(
    "next-track",
    "Próxima faixa",
    "Avança para a próxima música",
    "Áudio e sistema",
    "SkipForward",
    "Controle de mídia",
    "Next Track",
  ),
  template(
    "previous-track",
    "Faixa anterior",
    "Volta para a música anterior",
    "Áudio e sistema",
    "SkipBack",
    "Controle de mídia",
    "Previous Track",
  ),
  template(
    "screenshot",
    "Capturar tela",
    "Salva uma captura da tela atual",
    "Áudio e sistema",
    "Camera",
    "Atalho de teclado",
    "Win + Shift + S",
  ),
  template(
    "lock",
    "Bloquear Windows",
    "Bloqueia a sessão do computador",
    "Áudio e sistema",
    "LockKeyhole",
    "Atalho de teclado",
    "Win + L",
  ),
  template(
    "sleep",
    "Suspender",
    "Coloca o computador em suspensão",
    "Áudio e sistema",
    "Moon",
    "Comando do sistema",
    "sleep",
  ),
  template(
    "task-manager",
    "Gerenciador de tarefas",
    "Abre os processos do Windows",
    "Áudio e sistema",
    "Activity",
    "Atalho de teclado",
    "Ctrl + Shift + Esc",
  ),

  template(
    "steam",
    "Steam",
    "Abrir sua biblioteca de jogos",
    "Jogos e streaming",
    "Gamepad2",
    "Abrir aplicativo",
    "steam.exe",
    { brand: "steam" },
  ),
  template(
    "epic",
    "Epic Games",
    "Abrir a Epic Games Store",
    "Jogos e streaming",
    "Gamepad",
    "Abrir aplicativo",
    "epicgameslauncher.exe",
    { brand: "epicgames" },
  ),
  template(
    "twitch",
    "Twitch",
    "Abrir seu painel de transmissão",
    "Jogos e streaming",
    "Twitch",
    "Abrir site",
    "https://twitch.tv",
    { brand: "twitch" },
  ),
  template(
    "youtube",
    "YouTube",
    "Abrir o YouTube Studio",
    "Jogos e streaming",
    "Youtube",
    "Abrir site",
    "https://studio.youtube.com",
    { brand: "youtube" },
  ),
  template(
    "obs",
    "OBS Studio",
    "Abrir o software de transmissão",
    "Jogos e streaming",
    "Video",
    "Abrir aplicativo",
    "obs64.exe",
    { brand: "obsstudio" },
  ),
  template(
    "stream",
    "Iniciar transmissão",
    "Começar a live na cena atual",
    "Jogos e streaming",
    "Radio",
    "Atalho de teclado",
    "Ctrl + Shift + S",
  ),
  template(
    "record",
    "Gravar tela",
    "Iniciar ou parar uma gravação",
    "Jogos e streaming",
    "CircleDot",
    "Atalho de teclado",
    "Ctrl + Shift + R",
  ),
  template(
    "scene",
    "Cena principal",
    "Alternar para a cena principal",
    "Jogos e streaming",
    "Clapperboard",
    "Atalho de teclado",
    "Ctrl + 1",
  ),
  template(
    "mic-stream",
    "Microfone da live",
    "Silenciar o microfone da transmissão",
    "Jogos e streaming",
    "Mic",
    "Atalho de teclado",
    "Ctrl + Shift + M",
  ),
  template(
    "clip",
    "Salvar clipe",
    "Guardar os últimos 30 segundos",
    "Jogos e streaming",
    "Scissors",
    "Atalho de teclado",
    "Alt + F10",
  ),

  template(
    "website",
    "Abrir site",
    "Abrir um endereço no navegador",
    "Navegação e utilidades",
    "ExternalLink",
    "Abrir site",
    "https://",
  ),
  template(
    "new-tab",
    "Nova guia",
    "Abrir uma nova guia no navegador",
    "Navegação e utilidades",
    "PlusSquare",
    "Atalho de teclado",
    "Ctrl + T",
  ),
  template(
    "reopen-tab",
    "Reabrir guia",
    "Restaurar a última guia fechada",
    "Navegação e utilidades",
    "RotateCcw",
    "Atalho de teclado",
    "Ctrl + Shift + T",
  ),
  template(
    "copy",
    "Copiar",
    "Copiar o item selecionado",
    "Navegação e utilidades",
    "Copy",
    "Atalho de teclado",
    "Ctrl + C",
  ),
  template(
    "paste",
    "Colar",
    "Colar o conteúdo da área de transferência",
    "Navegação e utilidades",
    "Clipboard",
    "Atalho de teclado",
    "Ctrl + V",
  ),
  template(
    "undo",
    "Desfazer",
    "Desfazer a última ação",
    "Navegação e utilidades",
    "Undo2",
    "Atalho de teclado",
    "Ctrl + Z",
  ),
  template(
    "redo",
    "Refazer",
    "Refazer a última ação desfeita",
    "Navegação e utilidades",
    "Redo2",
    "Atalho de teclado",
    "Ctrl + Y",
  ),
  template(
    "emoji",
    "Emojis",
    "Abrir o seletor de emojis do Windows",
    "Navegação e utilidades",
    "Smile",
    "Atalho de teclado",
    "Win + .",
  ),
  template(
    "timer",
    "Cronômetro",
    "Abrir o relógio e cronômetro",
    "Navegação e utilidades",
    "Timer",
    "Abrir aplicativo",
    "ms-clock:",
  ),
  template(
    "text",
    "Inserir texto",
    "Digitar um texto usado com frequência",
    "Navegação e utilidades",
    "Type",
    "Inserir texto",
    "Obrigado!",
  ),
];

export const DEFAULT_CUSTOM: DeckItem[] = [
  {
    ...template(
      "custom-standup",
      "Daily",
      "Abrir a daily no Google Meet",
      "Aplicativos e produtividade",
      "Video",
      "Abrir site",
      "https://meet.google.com",
    ),
    id: "custom-daily",
    templateId: "custom-daily",
    custom: true,
    color: "#E85002",
    gradient: false,
  },
  {
    ...template(
      "custom-focus",
      "Modo foco",
      "Silenciar tudo e iniciar 25 minutos",
      "Navegação e utilidades",
      "TimerReset",
      "Atalho de teclado",
      "Win + A",
    ),
    id: "custom-focus",
    templateId: "custom-focus",
    custom: true,
    color: "#646464",
    gradient: false,
  },
];

export function instantiateItem(item: DeckItem, instanceId: string): DeckItem {
  return { ...item, id: instanceId, custom: item.custom };
}

export function createEmptyPage(id: string, name: string): DeckPage {
  return { id, name, slots: Array<DeckItem | null>(DECK_SLOTS).fill(null) };
}

export function moveGridItem(
  slots: Array<DeckItem | null>,
  from: number,
  to: number,
): Array<DeckItem | null> {
  if (from === to || from < 0 || to < 0 || from >= DECK_SLOTS || to >= DECK_SLOTS)
    return [...slots];
  const next = [...slots];
  const target = next[to] ?? null;
  next[to] = next[from] ?? null;
  next[from] = target;
  return next;
}

function pageFromTemplates(id: string, name: string, ids: string[]): DeckPage {
  const page = createEmptyPage(id, name);
  ids.forEach((templateId, index) => {
    const item = LIBRARY.find((entry) => entry.templateId === templateId);
    if (item && index < DECK_SLOTS) page.slots[index] = instantiateItem(item, `${id}-${index}`);
  });
  return page;
}

export const DEFAULT_PAGES: DeckPage[] = [
  pageFromTemplates("geral", "Geral", [
    "chrome",
    "vscode",
    "spotify",
    "notion",
    "play-pause",
    "volume-up",
    "volume-down",
    "mute",
    "screenshot",
    "copy",
    "paste",
    "lock",
  ]),
  pageFromTemplates("jogos", "Jogos", [
    "steam",
    "epic",
    "discord",
    "spotify",
    "stream",
    "record",
    "mic-stream",
    "clip",
    "volume-up",
    "volume-down",
    "screenshot",
  ]),
  pageFromTemplates("streaming", "Streaming", [
    "obs",
    "twitch",
    "youtube",
    "discord",
    "stream",
    "record",
    "scene",
    "mic-stream",
    "clip",
    "volume-up",
    "volume-down",
    "mute",
  ]),
  pageFromTemplates("produtividade", "Produtividade", [
    "notion",
    "slack",
    "word",
    "excel",
    "chrome",
    "new-tab",
    "copy",
    "paste",
    "undo",
    "timer",
    "text",
    "lock",
  ]),
];

export const INITIAL_ACTIVITY: ActivityItem[] = [
  {
    id: "a1",
    label: "Spotify executado",
    detail: "Página Geral · Botão 3",
    time: "há 2 min",
    icon: "Music2",
  },
  {
    id: "a2",
    label: "Volume alterado para 65%",
    detail: "Galaxy A10 · Página Geral",
    time: "há 8 min",
    icon: "Volume2",
  },
  {
    id: "a3",
    label: "Captura de tela salva",
    detail: "Página Geral · Botão 9",
    time: "há 24 min",
    icon: "Camera",
  },
  {
    id: "a4",
    label: "Deck sincronizado",
    detail: `${DEFAULT_PAGES.length} páginas · ${DEFAULT_PAGES.reduce((total, page) => total + page.slots.filter(Boolean).length, 0)} botões`,
    time: "há 31 min",
    icon: "RefreshCw",
  },
];

// ---------- Cor do nome do botão ----------

export const LABEL_COLORS: Record<LabelColor, string> = { black: "#000000", white: "#FFFFFF" };

export const LABEL_COLOR_OPTIONS: Array<{ value: LabelColor; label: string }> = [
  { value: "black", label: "Preto" },
  { value: "white", label: "Branco" },
];

/** Contraste mínimo aceito para o nome do botão (texto de interface). */
export const LABEL_MIN_CONTRAST = 3;

/** Cores do gradiente oficial na região onde o nome aparece (parte inferior do botão). */
const GRADIENT_LABEL_REFERENCE = ["#C10801", "#E85002"] as const;

type LabelContext = Pick<DeckItem, "color" | "gradient" | "labelColor">;

export function labelContrast(item: LabelContext, color: LabelColor): number {
  const backgrounds: readonly string[] = item.gradient ? GRADIENT_LABEL_REFERENCE : [item.color];
  return Math.min(
    ...backgrounds.map((background) => contrastRatio(LABEL_COLORS[color], background)),
  );
}

/** Padrão: branco (identidade atual do design); preto só quando o branco ficaria ilegível. */
export function resolveLabelColor(item: LabelContext): LabelColor {
  if (item.labelColor) return item.labelColor;
  return labelContrast(item, "white") >= LABEL_MIN_CONTRAST ? "white" : "black";
}

export function hasLowLabelContrast(item: LabelContext): boolean {
  return labelContrast(item, resolveLabelColor(item)) < LABEL_MIN_CONTRAST;
}

// ---------- Fundo fixo dos botões com logotipo oficial ----------

/** Botões da biblioteca com logotipo oficial têm o fundo travado; botões personalizados, não. */
export function isBackgroundLocked(item: Pick<DeckItem, "brand" | "custom">): boolean {
  return !item.custom && isKnownBrand(item.brand);
}

/** Remove de uma atualização as mudanças de fundo que a regra do logotipo oficial não permite. */
export function sanitizeItemUpdates(
  item: Pick<DeckItem, "brand" | "custom">,
  updates: Partial<DeckItem>,
): Partial<DeckItem> {
  const removesBrand = "brand" in updates && !updates.brand;
  if (!isBackgroundLocked(item) || removesBrand) return updates;
  const allowed = { ...updates };
  delete allowed.color;
  delete allowed.gradient;
  return allowed;
}

/** Garante o fundo original da biblioteca em dados antigos (estado salvo ou backup importado). */
export function enforceBrandBackground(item: DeckItem): DeckItem {
  if (!isBackgroundLocked(item)) return item;
  const original = LIBRARY.find((entry) => entry.templateId === item.templateId);
  if (!original) return item;
  return { ...item, color: original.color, gradient: original.gradient };
}

import {
  GRID_LIMITS,
  type Action,
  type ActionType,
  type Button,
  type CreateButtonInput,
  type LibraryCategory,
  type LibraryItem,
  type Page,
} from "@tapdeck/shared";
import type { CSSProperties } from "react";
import { ACTION_TYPE_LABELS, MEDIA_LABELS, SYSTEM_LABELS } from "@/i18n/pt-br";
import { formatKeys } from "./hotkey";

export const DECK_SLOTS = GRID_LIMITS.defaultCols * GRID_LIMITS.defaultRows;

export const CATEGORIES: ReadonlyArray<{ key: LibraryCategory; name: string; short: string }> = [
  { key: "apps", name: "Aplicativos e produtividade", short: "Aplicativos" },
  { key: "audio_system", name: "Áudio e sistema", short: "Áudio e sistema" },
  { key: "games", name: "Jogos e streaming", short: "Jogos e streaming" },
  { key: "tools", name: "Navegação e utilidades", short: "Navegação" },
];

export const categoryName = (key: LibraryCategory): string =>
  CATEGORIES.find((category) => category.key === key)?.name ?? "";

/** Tipo do dado arrastado de um card da biblioteca: a chave do item. */
export const LIBRARY_DRAG_TYPE = "application/x-tapdeck-template";

/** As células da página em ordem de leitura; `null` é um espaço vazio. */
export function pageSlots({ rows, cols, buttons }: Page): Array<Button | null> {
  const slots = Array<Button | null>(rows * cols).fill(null);
  for (const button of buttons) slots[button.row * cols + button.col] = button;
  return slots;
}

/** Colunas e linhas de mesmo tamanho, na medida da página. */
export const gridTemplate = ({ cols, rows }: Pick<Page, "cols" | "rows">): CSSProperties => ({
  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
  gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
});

export const slotCell = (slot: number, cols: number) => ({
  row: Math.floor(slot / cols),
  col: slot % cols,
});

/** Primeiro espaço livre, ou o pedido, se estiver livre. `null` com a página cheia. */
export function freeSlot(page: Page, requested?: number): number | null {
  const slots = pageSlots(page);
  if (requested !== undefined && slots[requested] === null) return requested;
  const first = slots.indexOf(null);
  return first === -1 ? null : first;
}

/** O botão que um item da biblioteca cria. Modelos só têm ação depois de preenchidos. */
export function buttonFromItem(
  item: Omit<LibraryItem, "action">,
  action: Action,
): Omit<CreateButtonInput, "row" | "col"> {
  const { key, name, icon, color, gradient, labelColor } = item;
  return {
    label: name,
    icon,
    color,
    gradient: gradient ?? false,
    ...(labelColor && { labelColor }),
    action,
    libraryKey: key,
  };
}

/** Nome de uma cópia, sem passar do limite do contrato. */
export const copyName = (name: string, limit: number): string =>
  `${name.slice(0, limit - " cópia".length).trimEnd()} cópia`;

export const actionTypeLabel = (type: ActionType): string => ACTION_TYPE_LABELS[type];

/** O tipo de ação de um item. Nos modelos, que ainda não têm ação, diz o que ela será. */
export function itemActionLabel({ action, template }: LibraryItem): string {
  return actionTypeLabel(action?.type ?? (template === "url" ? "open_url" : "open_app"));
}

/** Busca por nome, descrição, categoria ou ação, sem diferenciar acentos ("musica" acha "Música"). */
export function matchesSearch(item: LibraryItem, search: string): boolean {
  const detail = item.action ? actionDetail(item.action) : "";
  const text = [
    item.name,
    item.description,
    categoryName(item.category),
    itemActionLabel(item),
    detail,
  ].join(" ");
  return normalize(text).includes(normalize(search.trim()));
}

const normalize = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** O que a ação faz, em poucas palavras: "Ctrl + C", "spotify.exe". */
export function actionDetail(action: Action): string {
  switch (action.type) {
    case "hotkey":
      return formatKeys(action.keys);
    case "open_app":
      return action.target.value;
    case "open_url":
      return action.url;
    case "media":
      return MEDIA_LABELS[action.command];
    case "system":
      return SYSTEM_LABELS[action.command];
  }
}

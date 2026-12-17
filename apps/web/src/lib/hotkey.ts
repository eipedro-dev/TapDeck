import { KEY_NAMES, type KeyName } from "@tapdeck/shared";
import { KEY_LABELS } from "@/i18n/pt-br";

export const MODIFIERS = ["Ctrl", "Shift", "Alt", "Win"] as const satisfies KeyName[];
export type Modifier = (typeof MODIFIERS)[number];

export const isModifier = (key: KeyName): key is Modifier =>
  (MODIFIERS as readonly KeyName[]).includes(key);

/** As teclas que completam um atalho. */
export const MAIN_KEYS = KEY_NAMES.filter((key) => !isModifier(key));

export const keyLabel = (key: KeyName): string => KEY_LABELS[key] ?? key;

export const formatKeys = (keys: readonly KeyName[]): string => keys.map(keyLabel).join(" + ");

const BY_CODE: Record<string, KeyName> = {
  Escape: "Esc",
  Tab: "Tab",
  Enter: "Enter",
  NumpadEnter: "Enter",
  Space: "Space",
  Backspace: "Backspace",
  Delete: "Delete",
  Insert: "Insert",
  Home: "Home",
  End: "End",
  PageUp: "PageUp",
  PageDown: "PageDown",
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right",
  PrintScreen: "PrintScreen",
  Period: "Period",
};

type KeyPress = Pick<KeyboardEvent, "code" | "key" | "ctrlKey" | "shiftKey" | "altKey" | "metaKey">;

function mainKey({ code, key }: KeyPress): KeyName | undefined {
  // A letra vem de `key`: em teclados que não são QWERTY, `code` diria outra.
  const letter = /^[a-z]$/i.test(key) ? key.toUpperCase() : /^Key([A-Z])$/.exec(code)?.[1];
  const name = letter ?? /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1] ?? BY_CODE[code] ?? code;
  return MAIN_KEYS.find((candidate) => candidate === name);
}

/** O atalho pressionado, ou `null` enquanto só há Ctrl, Shift, Alt ou Win. */
export function keysFromEvent(event: KeyPress): KeyName[] | null {
  const main = mainKey(event);
  if (!main) return null;
  const pressed = [event.ctrlKey, event.shiftKey, event.altKey, event.metaKey];
  return [...MODIFIERS.filter((_, index) => pressed[index]), main];
}

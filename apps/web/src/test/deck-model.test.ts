import { DEFAULT_LAYOUT, LIBRARY, type LibraryItem, type Page } from "@tapdeck/shared";
import { describe, expect, it } from "vitest";
import { parseAppTarget } from "@/lib/app-target";
import {
  actionDetail,
  buttonFromItem,
  copyName,
  DECK_SLOTS,
  freeSlot,
  itemActionLabel,
  matchesSearch,
  pageSlots,
  slotCell,
} from "@/lib/deck";
import { formatKeys, keysFromEvent } from "@/lib/hotkey";
import { withMovedButton, withoutButton, withSwappedPages } from "@/lib/layout-edits";
import { formatCountdown } from "@/lib/time";

const main = DEFAULT_LAYOUT.pages[0]!;
const emptyPage: Page = { ...main, buttons: [] };
const item = (key: string): LibraryItem => LIBRARY.find((entry) => entry.key === key)!;

describe("page slots", () => {
  it("reads the 4 × 3 grid in order, with null in the empty cells", () => {
    expect(DECK_SLOTS).toBe(12);
    expect(pageSlots(emptyPage)).toEqual(Array(12).fill(null));
    const page = { ...main, buttons: [{ ...main.buttons[0]!, row: 1, col: 2 }] };
    expect(pageSlots(page)[6]?.id).toBe(main.buttons[0]!.id);
    expect(slotCell(6, 4)).toEqual({ row: 1, col: 2 });
  });

  it("uses the requested slot when free, the first free one otherwise, or none", () => {
    expect(freeSlot(emptyPage, 5)).toBe(5);
    expect(freeSlot(withoutButton(DEFAULT_LAYOUT, "main-3").pages[0]!, 0)).toBe(2);
    expect(freeSlot(main)).toBeNull();
  });
});

describe("layout edits", () => {
  it("swaps two buttons when the target cell is taken", () => {
    const target = { pageId: "main", row: 2, col: 3 };
    const page = withMovedButton(DEFAULT_LAYOUT, "main-1", target).pages[0]!;
    expect(pageSlots(page)[11]?.id).toBe("main-1");
    expect(pageSlots(page)[0]?.id).toBe("main-12");
    expect(page.buttons).toHaveLength(12);
  });

  it("swaps neighbor pages and ignores a move past the edge", () => {
    const ids = (direction: -1 | 1) =>
      withSwappedPages(DEFAULT_LAYOUT, "main", direction).pages.map((page) => page.id);
    expect(ids(1)).toEqual(["media", "main"]);
    expect(ids(-1)).toEqual(["main", "media"]);
  });
});

describe("library items", () => {
  it("creates a button that keeps the look and remembers where it came from", () => {
    const spotify = item("spotify");
    expect(buttonFromItem(spotify, spotify.action!)).toEqual({
      label: "Spotify",
      icon: spotify.icon,
      color: "#191919",
      gradient: false,
      action: spotify.action,
      libraryKey: "spotify",
    });
  });

  it("describes the action, also for templates that still have none", () => {
    expect(actionDetail(item("mute").action!)).toBe("Silenciar som");
    expect(actionDetail({ type: "hotkey", keys: ["Win", "Period"] })).toBe("Win + .");
    const templates = LIBRARY.filter((entry) => entry.template);
    expect(templates.map(itemActionLabel).sort()).toEqual(["Abrir aplicativo", "Abrir site"]);
  });

  it("finds items without caring about accents or case", () => {
    expect(matchesSearch(item("mute"), "SILENCIAR")).toBe(true);
    expect(matchesSearch(item("mute"), "audio e sistema")).toBe(true);
    expect(matchesSearch(item("mute"), "spotify")).toBe(false);
  });

  it("names copies within the limit of the contract", () => {
    expect(copyName("Chrome", 24)).toBe("Chrome cópia");
    expect(copyName("Um nome com 24 caractere", 24)).toHaveLength(24);
  });
});

describe("app target", () => {
  it.each([
    ["chrome.exe", "path"],
    ["  C:\\Apps\\Meu App\\app.lnk ", "path"],
    ["Microsoft.WindowsCalculator_8wekyb3d8bbwe!App", "uwp"],
    ["ms-settings:", "protocol"],
  ])("understands %s", (text, kind) => {
    expect(parseAppTarget(text)).toEqual({ kind, value: text.trim() });
  });

  it.each(["", "chrome", "script.bat", "powershell.ps1", "steam://run", 'a"b.exe'])(
    "refuses %j",
    (text) => expect(parseAppTarget(text)).toBeNull(),
  );
});

describe("hotkey recording", () => {
  const press = (code: string, key: string, modifiers: Partial<KeyboardEvent> = {}) =>
    keysFromEvent({
      code,
      key,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      metaKey: false,
      ...modifiers,
    });

  it("waits for a key besides the modifiers", () => {
    expect(press("ControlLeft", "Control", { ctrlKey: true })).toBeNull();
  });

  it("reads modifiers, letters, digits and named keys", () => {
    expect(press("KeyS", "S", { ctrlKey: true, shiftKey: true })).toEqual(["Ctrl", "Shift", "S"]);
    expect(press("Digit4", "$", { shiftKey: true })).toEqual(["Shift", "4"]);
    expect(press("ArrowUp", "ArrowUp", { altKey: true })).toEqual(["Alt", "Up"]);
    expect(press("F11", "F11")).toEqual(["F11"]);
  });

  it("trusts the letter over the position, for keyboards that are not QWERTY", () => {
    expect(press("KeyQ", "a", { ctrlKey: true })).toEqual(["Ctrl", "A"]);
  });

  it("ignores keys outside the contract", () => {
    expect(press("IntlRo", "/")).toBeNull();
  });

  it("shows the keys in Portuguese", () => {
    expect(formatKeys(["Ctrl", "Space"])).toBe("Ctrl + Espaço");
  });
});

it("formats the countdown", () => {
  expect(formatCountdown(120)).toBe("2:00");
  expect(formatCountdown(65)).toBe("1:05");
  expect(formatCountdown(9)).toBe("0:09");
});

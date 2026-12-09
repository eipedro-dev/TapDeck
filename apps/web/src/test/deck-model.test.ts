import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  createEmptyPage,
  DECK_SLOTS,
  DEFAULT_CUSTOM,
  DEFAULT_PAGES,
  INITIAL_ACTIVITY,
  LIBRARY,
  moveGridItem,
} from "@/lib/deck-data";

describe("Deck model", () => {
  it("creates the requested 4 × 3 grid with exactly 12 empty slots", () => {
    const page = createEmptyPage("test", "Teste");
    expect(page.slots).toHaveLength(12);
    expect(page.slots.every((slot) => slot === null)).toBe(true);
    expect(DECK_SLOTS).toBe(12);
  });

  it("swaps two occupied positions when dragging a button", () => {
    const first = LIBRARY[0]!;
    const second = LIBRARY[1]!;
    const page = createEmptyPage("test", "Teste");
    page.slots[0] = first;
    page.slots[3] = second;
    const moved = moveGridItem(page.slots, 0, 3);
    expect(moved[0]?.id).toBe(second.id);
    expect(moved[3]?.id).toBe(first.id);
    expect(moved).toHaveLength(12);
  });

  it("ships 43 templates in four categories (no programming category)", () => {
    expect(LIBRARY).toHaveLength(43);
    expect(CATEGORIES.map((category) => category.name)).toEqual([
      "Aplicativos e produtividade",
      "Áudio e sistema",
      "Jogos e streaming",
      "Navegação e utilidades",
    ]);
    const sizes = CATEGORIES.map(
      (category) => LIBRARY.filter((item) => item.category === category.name).length,
    );
    expect(sizes).toEqual([13, 10, 10, 10]);
  });

  it("keeps VS Code, GitHub and Docker as regular apps with their own logos", () => {
    for (const [id, brand] of [
      ["vscode", "visualstudiocode"],
      ["github", "github"],
      ["docker", "docker"],
    ] as const) {
      const item = LIBRARY.find((entry) => entry.templateId === id);
      expect(item, id).toBeDefined();
      expect(item?.category).toBe("Aplicativos e produtividade");
      expect(item?.brand).toBe(brand);
    }
  });

  it("does not ship the remaining programming buttons", () => {
    const ids = LIBRARY.map((item) => item.templateId);
    for (const removed of ["terminal", "devtools", "format", "toggle-terminal"]) {
      expect(ids).not.toContain(removed);
    }
  });

  it("keeps default pages free of broken references", () => {
    const templateIds = new Set(LIBRARY.map((item) => item.templateId));
    expect(DEFAULT_PAGES.map((page) => page.id)).not.toContain("desenvolvimento");
    for (const page of DEFAULT_PAGES) {
      for (const item of page.slots) {
        if (item)
          expect(templateIds.has(item.templateId), `${page.id}: ${item.templateId}`).toBe(true);
      }
    }
    const geral = DEFAULT_PAGES.find((page) => page.id === "geral")!;
    expect(geral.slots.filter(Boolean)).toHaveLength(DECK_SLOTS);
  });

  it("reports the real page and button counts in the initial activity", () => {
    const buttons = DEFAULT_PAGES.reduce((sum, page) => sum + page.slots.filter(Boolean).length, 0);
    const sync = INITIAL_ACTIVITY.find((entry) => entry.label === "Deck sincronizado")!;
    expect(sync.detail).toBe(`${DEFAULT_PAGES.length} páginas · ${buttons} botões`);
  });

  it("does not ship free-text terminal commands in the library or the default custom buttons", () => {
    const ids = [...LIBRARY, ...DEFAULT_CUSTOM].map((item) => item.id);
    for (const removed of ["git-pull", "git-push", "run-project", "custom-deploy"]) {
      expect(ids).not.toContain(removed);
    }
  });
});

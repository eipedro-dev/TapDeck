import { describe, expect, it } from "vitest";
import { CATEGORIES, createEmptyPage, DECK_SLOTS, LIBRARY, moveGridItem } from "@/lib/deck-data";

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

  it("ships 50 templates across the five requested categories", () => {
    expect(LIBRARY).toHaveLength(50);
    for (const category of CATEGORIES) {
      expect(LIBRARY.filter((item) => item.category === category.name)).toHaveLength(10);
    }
  });
});

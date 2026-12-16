import { GLYPH_ICON_KEYS } from "@tapdeck/shared";
import { describe, expect, it } from "vitest";
import { ICON_LABELS } from "@/i18n/pt-br";
import { GLYPH_ICONS } from "@/lib/glyph-icons";

describe("glyph icons", () => {
  it("has a component and a name in Portuguese for every key of the contract", () => {
    for (const key of GLYPH_ICON_KEYS) {
      expect(GLYPH_ICONS[key], key).toBeTruthy();
      expect(ICON_LABELS[key], key).toBeTruthy();
    }
  });

  it("gives each icon a different name", () => {
    expect(new Set(Object.values(ICON_LABELS)).size).toBe(GLYPH_ICON_KEYS.length);
  });
});

import { describe, expect, it } from "vitest";
import { ICON_CHOICES } from "@/components/tapdeck/deck-icon";
import { DEFAULT_CUSTOM, INITIAL_ACTIVITY, LIBRARY } from "@/lib/deck-data";
import { ICONS } from "@/lib/icons";

describe("Reicon icon map", () => {
  it("has a Reicon component for every icon name used by the data", () => {
    const used = new Set<string>([
      ...LIBRARY.map((item) => item.icon),
      ...DEFAULT_CUSTOM.map((item) => item.icon),
      ...INITIAL_ACTIVITY.map((entry) => entry.icon),
      ...ICON_CHOICES,
    ]);
    const missing = [...used].filter((name) => !ICONS[name]);
    expect(missing).toEqual([]);
  });

  it("exposes only renderable components", () => {
    for (const [name, Icon] of Object.entries(ICONS)) {
      expect(Icon, name).toBeTruthy();
    }
  });
});

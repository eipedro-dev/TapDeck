import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fireEvent, render } from "@testing-library/react";
import { BRAND_ICON_KEYS } from "@tapdeck/shared";
import { describe, expect, it } from "vitest";
import { DeckIcon } from "@/components/tapdeck/deck-icon";
import { BRAND_ICONS, brandIconSrc } from "@/lib/brand-icons";

const publicDir = path.resolve(process.cwd(), "public");
const publicFile = (src: string) => path.join(publicDir, src);
const builtin = (key: string) => ({ kind: "builtin" as const, key });

describe("local brand icons", () => {
  it("offers every file of the icons folder in the app, and nothing else", () => {
    const files = ["apps", "games"].flatMap((group) =>
      readdirSync(publicFile(`assets/icons/${group}`)).map(
        (file) => `/assets/icons/${group}/${file}`,
      ),
    );
    expect(BRAND_ICON_KEYS.map(brandIconSrc).sort()).toEqual(files.sort());
  });

  it("has a valid local file for every brand", () => {
    for (const brand of BRAND_ICON_KEYS) {
      const src = brandIconSrc(brand);
      expect(existsSync(publicFile(src)), `missing ${src}`).toBe(true);
      if (BRAND_ICONS[brand].format === "webp") {
        const header = readFileSync(publicFile(src)).subarray(0, 12).toString("latin1");
        expect(header, brand).toMatch(/^RIFF[\s\S]{4}WEBP$/);
        continue;
      }
      const svg = readFileSync(publicFile(src), "utf8");
      expect(svg.trimStart().startsWith("<svg"), brand).toBe(true);
      expect(svg, brand).toContain("viewBox=");
      expect(svg, brand).not.toMatch(/<script|https?:\/\/(?!www\.w3\.org)/);
      // href só pode apontar para o próprio arquivo (#id) ou para uma imagem embutida.
      expect(svg, brand).not.toMatch(/href=(?!["'](?:#|data:image\/))/);
    }
  });

  it("builds local paths grouped by apps and games", () => {
    expect(brandIconSrc("googlechrome")).toBe("/assets/icons/apps/googlechrome.webp");
    expect(brandIconSrc("steam")).toBe("/assets/icons/games/steam.svg");
  });

  it("renders the local image for an official icon", () => {
    const { container } = render(<DeckIcon icon={builtin("googlechrome")} />);
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("src", "/assets/icons/apps/googlechrome.webp");
    expect(img).toHaveAttribute("alt", "Logotipo Google Chrome");
  });

  it("falls back to the generic icon when the file fails to load", () => {
    const { container } = render(<DeckIcon icon={builtin("googlechrome")} />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });

  it("uses the generic icon for a key this version does not know", () => {
    const { container } = render(<DeckIcon icon={builtin("not-an-icon")} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });

  it("does not load logos, fonts or scripts from remote hosts", () => {
    const html = readFileSync(path.resolve(process.cwd(), "index.html"), "utf8");
    expect(html).not.toMatch(/fonts\.googleapis|cdn\./);
    const source = readFileSync(
      path.resolve(process.cwd(), "src/components/tapdeck/deck-icon.tsx"),
      "utf8",
    );
    expect(source).not.toMatch(/simpleicons|https?:\/\//);
  });
});

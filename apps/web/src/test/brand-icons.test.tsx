import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DeckIcon } from "@/components/tapdeck/deck-icon";
import { BRAND_ICONS, brandIconSrc } from "@/lib/brand-icons";
import { LIBRARY } from "@/lib/deck-data";

const publicFile = (src: string) => path.resolve(process.cwd(), "public", `.${src}`);

// Marca fictícia: hoje nenhuma marca real está pendente.
const PENDING_BRAND = "test-pending-brand";

describe("local brand icons", () => {
  beforeEach(() => {
    BRAND_ICONS[PENDING_BRAND] = { group: "apps", pending: true };
  });
  afterEach(() => {
    delete BRAND_ICONS[PENDING_BRAND];
  });

  it("registers every brand used by the library", () => {
    for (const item of LIBRARY) {
      if (item.brand) expect(BRAND_ICONS[item.brand], item.templateId).toBeDefined();
    }
  });

  it("has a valid local file for every registered brand that is not pending", () => {
    for (const [brand, info] of Object.entries(BRAND_ICONS)) {
      const src = `/assets/icons/${info.group}/${brand}.${info.format ?? "svg"}`;
      if (info.pending) {
        expect(existsSync(publicFile(src)), `${brand} is pending but the file exists`).toBe(false);
        continue;
      }
      expect(existsSync(publicFile(src)), `missing ${src}`).toBe(true);
      if (info.format === "webp") {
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

  it("builds local paths grouped by apps and games, and none for pending or unknown brands", () => {
    expect(brandIconSrc("googlechrome")).toBe("/assets/icons/apps/googlechrome.webp");
    expect(brandIconSrc("steam")).toBe("/assets/icons/games/steam.svg");
    expect(brandIconSrc(PENDING_BRAND)).toBeUndefined();
    expect(brandIconSrc("not-a-brand")).toBeUndefined();
    expect(brandIconSrc(undefined)).toBeUndefined();
  });

  it("renders the local image for an official icon", () => {
    const { container } = render(
      <DeckIcon item={{ icon: "Globe2", brand: "googlechrome", name: "Chrome" }} />,
    );
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("src", "/assets/icons/apps/googlechrome.webp");
    expect(img).toHaveAttribute("alt", "Logotipo Chrome");
  });

  it("falls back to the generic icon when the file fails to load", () => {
    const { container } = render(
      <DeckIcon item={{ icon: "Globe2", brand: "googlechrome", name: "Chrome" }} />,
    );
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });

  it("uses the generic icon (no request) while a brand file is pending", () => {
    const { container } = render(
      <DeckIcon item={{ icon: "FileText", brand: PENDING_BRAND, name: "Word" }} />,
    );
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

import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ButtonFields } from "@/components/tapdeck/button-editor";
import { DeckButton } from "@/components/tapdeck/deck-button";
import {
  DEFAULT_CUSTOM,
  enforceBrandBackground,
  hasLowLabelContrast,
  isBackgroundLocked,
  LIBRARY,
  resolveLabelColor,
  sanitizeItemUpdates,
  type DeckItem,
} from "@/lib/deck-data";
import { contrastRatio } from "@/lib/color";

const libraryItem = (id: string) => LIBRARY.find((item) => item.templateId === id)!;

function Harness({ initial }: { initial: DeckItem }) {
  const [item, setItem] = useState(initial);
  return (
    <>
      <div data-testid="preview">
        <DeckButton item={item} />
      </div>
      <ButtonFields
        item={item}
        onChange={(updates) =>
          setItem((current) => ({ ...current, ...sanitizeItemUpdates(current, updates) }))
        }
      />
    </>
  );
}

const previewLabel = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("[data-testid='preview'] [data-label-color]")!;

describe("contrast helpers", () => {
  it("computes WCAG contrast ratios", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
    expect(contrastRatio("#FFFFFF", "#FFFFFF")).toBeCloseTo(1, 5);
    expect(contrastRatio("#E85002", "#FFFFFF")).toBeGreaterThan(3);
  });
});

describe("button name color", () => {
  it("defaults to white (current design) and to black only when white would be illegible", () => {
    expect(resolveLabelColor({ color: "#191919", gradient: false })).toBe("white");
    expect(resolveLabelColor({ color: "#E85002", gradient: false })).toBe("white");
    expect(resolveLabelColor({ color: "#E85002", gradient: true })).toBe("white");
    expect(resolveLabelColor({ color: "#D9C3AB", gradient: false })).toBe("black");
    expect(resolveLabelColor({ color: "#D9C3AB", gradient: false, labelColor: "white" })).toBe(
      "white",
    );
  });

  it("flags a low-contrast choice", () => {
    expect(hasLowLabelContrast({ color: "#FFFFFF", gradient: false, labelColor: "white" })).toBe(
      true,
    );
    expect(hasLowLabelContrast({ color: "#FFFFFF", gradient: false, labelColor: "black" })).toBe(
      false,
    );
  });

  it("toggles between black and white and updates the preview immediately", () => {
    const { container } = render(<Harness initial={DEFAULT_CUSTOM[0]!} />);
    expect(previewLabel(container)).toHaveAttribute("data-label-color", "white");
    expect(previewLabel(container)).toHaveStyle({ color: "#FFFFFF" });

    fireEvent.click(screen.getByRole("button", { name: "Preto" }));
    expect(previewLabel(container)).toHaveAttribute("data-label-color", "black");
    expect(previewLabel(container)).toHaveStyle({ color: "#000000" });
    expect(screen.getByRole("button", { name: "Preto" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "Branco" }));
    expect(previewLabel(container)).toHaveAttribute("data-label-color", "white");
    expect(screen.getByRole("button", { name: "Branco" })).toHaveAttribute("aria-pressed", "true");
  });

  it("is independent from the icon and the background", () => {
    const { container } = render(<Harness initial={DEFAULT_CUSTOM[0]!} />);
    fireEvent.click(screen.getByRole("button", { name: "Preto" }));
    fireEvent.click(screen.getByRole("button", { name: "Selecionar cor #333333" }));
    expect(previewLabel(container)).toHaveAttribute("data-label-color", "black");
    fireEvent.click(screen.getByRole("button", { name: "Selecionar ícone Camera" }));
    expect(previewLabel(container)).toHaveAttribute("data-label-color", "black");
  });

  it("warns when the chosen color has low contrast with the background", () => {
    render(
      <Harness
        initial={{ ...DEFAULT_CUSTOM[0]!, color: "#FFFFFF", gradient: false, labelColor: "white" }}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Contraste baixo");
    fireEvent.click(screen.getByRole("button", { name: "Preto" }));
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("official brand icon background lock", () => {
  it("locks only library buttons that use an official logo", () => {
    expect(isBackgroundLocked(libraryItem("chrome"))).toBe(true);
    expect(isBackgroundLocked(libraryItem("steam"))).toBe(true);
    expect(isBackgroundLocked(libraryItem("word"))).toBe(true);
    expect(isBackgroundLocked(libraryItem("volume-up"))).toBe(false);
    expect(isBackgroundLocked({ brand: "googlechrome", custom: true })).toBe(false);
    expect(isBackgroundLocked(DEFAULT_CUSTOM[0]!)).toBe(false);
  });

  it("drops background changes for locked items but keeps the others", () => {
    const chrome = libraryItem("chrome");
    const result = sanitizeItemUpdates(chrome, {
      color: "#FF00FF",
      gradient: true,
      name: "Navegador",
      labelColor: "black",
    });
    expect(result).toEqual({ name: "Navegador", labelColor: "black" });
  });

  it("allows background changes on custom buttons and on library buttons without a logo", () => {
    const update = { color: "#FF00FF", gradient: false };
    expect(sanitizeItemUpdates(DEFAULT_CUSTOM[0]!, update)).toEqual(update);
    expect(sanitizeItemUpdates(libraryItem("mute"), update)).toEqual(update);
  });

  it("restores the library background for saved or imported locked items", () => {
    const chrome = libraryItem("chrome");
    const tampered = { ...chrome, color: "#FF00FF", gradient: true };
    expect(enforceBrandBackground(tampered)).toMatchObject({
      color: chrome.color,
      gradient: chrome.gradient,
    });
    const custom = { ...DEFAULT_CUSTOM[0]!, color: "#FF00FF" };
    expect(enforceBrandBackground(custom)).toBe(custom);
  });

  it("disables the background controls in the editor and explains why", () => {
    const { container } = render(<Harness initial={libraryItem("chrome")} />);
    expect(screen.getByRole("button", { name: "Selecionar cor #E85002" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Usar gradiente oficial" })).toBeDisabled();
    expect(screen.getByLabelText("Cor personalizada")).toBeDisabled();
    expect(screen.getByText(/Fundo fixo/)).toBeInTheDocument();

    const before = (container.querySelector("[data-testid='preview'] button") as HTMLElement).style
      .background;
    fireEvent.click(screen.getByRole("button", { name: "Selecionar cor #E85002" }));
    expect(
      (container.querySelector("[data-testid='preview'] button") as HTMLElement).style.background,
    ).toBe(before);
  });

  it("still lets the name color change on a locked button", () => {
    const { container } = render(<Harness initial={libraryItem("chrome")} />);
    fireEvent.click(screen.getByRole("button", { name: "Preto" }));
    expect(previewLabel(container)).toHaveAttribute("data-label-color", "black");
  });

  it("keeps the background editable on custom buttons", () => {
    const { container } = render(<Harness initial={DEFAULT_CUSTOM[0]!} />);
    const swatch = screen.getByRole("button", { name: "Selecionar cor #333333" });
    expect(swatch).toBeEnabled();
    fireEvent.click(swatch);
    expect(
      (container.querySelector("[data-testid='preview'] button") as HTMLElement).style.background,
    ).toContain("rgb(51, 51, 51)");
    expect(screen.queryByText(/Fundo fixo/)).toBeNull();
  });

  it("unlocks the background when the official logo is replaced by a generic icon", () => {
    render(<Harness initial={libraryItem("chrome")} />);
    expect(screen.getByRole("button", { name: "Selecionar cor #333333" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Selecionar ícone Camera" }));
    expect(screen.getByRole("button", { name: "Selecionar cor #333333" })).toBeEnabled();
  });
});

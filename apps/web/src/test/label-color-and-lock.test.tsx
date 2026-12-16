import { LIBRARY } from "@tapdeck/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { ButtonFields, type EditableButton } from "@/components/tapdeck/button-fields";
import { DeckButton } from "@/components/tapdeck/deck-button";
import { hasLowLabelContrast, isBackgroundLocked, resolveLabelColor } from "@/lib/appearance";
import { contrastRatio } from "@/lib/color";
import { buttonFromItem } from "@/lib/deck";
import { applyUpdates } from "@/lib/layout-edits";

const libraryButton = (key: string): EditableButton => {
  const item = LIBRARY.find((entry) => entry.key === key)!;
  return buttonFromItem(item, item.action!);
};

/** Criado a partir de um item que não é da biblioteca padrão. */
const CUSTOM: EditableButton = {
  label: "Daily",
  icon: { kind: "builtin", key: "video" },
  color: "#E85002",
  gradient: false,
  action: { type: "open_url", url: "https://exemplo.com" },
  libraryKey: "custom-1",
};

function Harness({ initial }: { initial: EditableButton }) {
  const [item, setItem] = useState(initial);
  return (
    <>
      <div data-testid="preview">
        <DeckButton item={item} />
      </div>
      <ButtonFields
        item={item}
        onChange={(updates) => setItem((current) => applyUpdates(current, updates))}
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
    const { container } = render(<Harness initial={CUSTOM} />);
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
    const { container } = render(<Harness initial={CUSTOM} />);
    fireEvent.click(screen.getByRole("button", { name: "Preto" }));
    fireEvent.click(screen.getByRole("button", { name: "Selecionar cor #333333" }));
    expect(previewLabel(container)).toHaveAttribute("data-label-color", "black");
    fireEvent.click(screen.getByRole("button", { name: "Selecionar ícone Câmera" }));
    expect(previewLabel(container)).toHaveAttribute("data-label-color", "black");
  });

  it("warns when the chosen color has low contrast with the background", () => {
    render(
      <Harness initial={{ ...CUSTOM, color: "#FFFFFF", gradient: false, labelColor: "white" }} />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Contraste baixo");
    fireEvent.click(screen.getByRole("button", { name: "Preto" }));
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("official brand icon background lock", () => {
  it("locks only default library buttons that use an official logo", () => {
    expect(isBackgroundLocked(libraryButton("googlechrome"))).toBe(true);
    expect(isBackgroundLocked(libraryButton("steam"))).toBe(true);
    expect(isBackgroundLocked(libraryButton("volume_up"))).toBe(false);
    const logo = { kind: "builtin" as const, key: "googlechrome" };
    expect(isBackgroundLocked({ icon: logo, libraryKey: "custom-1" })).toBe(false);
    expect(isBackgroundLocked({ icon: logo })).toBe(false);
  });

  it("disables the background controls in the editor and explains why", () => {
    const { container } = render(<Harness initial={libraryButton("googlechrome")} />);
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
    const { container } = render(<Harness initial={libraryButton("googlechrome")} />);
    fireEvent.click(screen.getByRole("button", { name: "Preto" }));
    expect(previewLabel(container)).toHaveAttribute("data-label-color", "black");
  });

  it("keeps the background editable on custom buttons", () => {
    const { container } = render(<Harness initial={CUSTOM} />);
    const swatch = screen.getByRole("button", { name: "Selecionar cor #333333" });
    expect(swatch).toBeEnabled();
    fireEvent.click(swatch);
    expect(
      (container.querySelector("[data-testid='preview'] button") as HTMLElement).style.background,
    ).toContain("rgb(51, 51, 51)");
    expect(screen.queryByText(/Fundo fixo/)).toBeNull();
  });

  it("unlocks the background when the official logo is replaced by a generic icon", () => {
    render(<Harness initial={libraryButton("googlechrome")} />);
    expect(screen.getByRole("button", { name: "Selecionar cor #333333" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Selecionar ícone Câmera" }));
    expect(screen.getByRole("button", { name: "Selecionar cor #333333" })).toBeEnabled();
  });

  it("gives the dark background of the logos when one is chosen", () => {
    const { container } = render(<Harness initial={{ ...CUSTOM, gradient: true }} />);
    fireEvent.click(screen.getByRole("button", { name: "Selecionar logotipo Spotify" }));
    const preview = container.querySelector("[data-testid='preview'] button") as HTMLElement;
    expect(preview.style.background).toContain("rgb(25, 25, 25)");
    expect(preview.querySelector("img")).toHaveAttribute("src", "/assets/icons/apps/spotify.svg");
  });

  it("offers the 19 logos and marks the current one", () => {
    render(<Harness initial={libraryButton("googlechrome")} />);
    expect(screen.getAllByRole("button", { name: /Selecionar logotipo/ })).toHaveLength(19);
    expect(
      screen.getByRole("button", { name: "Selecionar logotipo Google Chrome" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});

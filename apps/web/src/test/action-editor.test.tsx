import type { Action } from "@tapdeck/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ActionEditor } from "@/components/tapdeck/action-editor";
import { chooseOption } from "./render-app";

function setup(initial: Action) {
  const onChange = vi.fn<(action: Action) => void>();
  const onValidity = vi.fn<(valid: boolean) => void>();
  function Harness() {
    const [action, setAction] = useState(initial);
    return (
      <ActionEditor
        idPrefix="test"
        action={action}
        onChange={(next) => {
          onChange(next);
          setAction(next);
        }}
        onValidity={onValidity}
      />
    );
  }
  render(<Harness />);
  return { onChange, onValidity };
}

const copy: Action = { type: "hotkey", keys: ["Ctrl", "C"] };
const toggle = (key: string) => fireEvent.click(screen.getByRole("button", { name: key }));

describe("action editor", () => {
  it("builds a hotkey by hand", async () => {
    const { onChange } = setup(copy);
    expect(screen.getByRole("button", { name: "Ctrl" })).toHaveAttribute("aria-pressed", "true");
    toggle("Shift");
    expect(onChange).toHaveBeenLastCalledWith({ type: "hotkey", keys: ["Ctrl", "Shift", "C"] });
    await chooseOption("Tecla", "Espaço");
    expect(onChange).toHaveBeenLastCalledWith({ type: "hotkey", keys: ["Ctrl", "Shift", "Space"] });
  });

  it("keeps at least one key", () => {
    const { onChange } = setup({ type: "hotkey", keys: ["Win"] });
    toggle("Win");
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Win" })).toHaveAttribute("aria-pressed", "true");
  });

  it("records the pressed keys", () => {
    const { onChange } = setup(copy);
    const record = screen.getByRole("button", { name: "Gravar" });
    fireEvent.keyDown(record, { code: "KeyV", key: "v", ctrlKey: true });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(record);
    expect(record).toHaveTextContent("Pressione o atalho…");
    fireEvent.keyDown(record, { code: "ControlLeft", key: "Control", ctrlKey: true });
    fireEvent.keyDown(record, { code: "KeyV", key: "v", ctrlKey: true });
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ type: "hotkey", keys: ["Ctrl", "V"] });
    expect(record).toHaveTextContent("Gravar");
  });

  it("changes to media and system at once, with a starting command", async () => {
    const { onChange } = setup(copy);
    await chooseOption("Tipo de ação", "Controle de mídia");
    expect(onChange).toHaveBeenLastCalledWith({ type: "media", command: "play_pause" });
    await chooseOption("Comando de mídia", "Silenciar som");
    expect(onChange).toHaveBeenLastCalledWith({ type: "media", command: "mute" });
    await chooseOption("Tipo de ação", "Comando do sistema");
    expect(onChange).toHaveBeenLastCalledWith({ type: "system", command: "lock" });
  });

  it("waits for a valid application and reports the field as incomplete meanwhile", async () => {
    const { onChange, onValidity } = setup(copy);
    await chooseOption("Tipo de ação", "Abrir aplicativo");
    expect(onValidity).toHaveBeenLastCalledWith(false);
    expect(onChange).not.toHaveBeenCalled();

    const field = screen.getByLabelText("Aplicativo");
    fireEvent.change(field, { target: { value: "instalar.bat" } });
    expect(field).toHaveAccessibleDescription(/Não reconheci/);
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(field, { target: { value: "notepad.exe" } });
    expect(onValidity).toHaveBeenLastCalledWith(true);
    expect(onChange).toHaveBeenLastCalledWith({
      type: "open_app",
      target: { kind: "path", value: "notepad.exe" },
    });
  });

  it("restores the saved action when the type goes back", async () => {
    const { onValidity } = setup(copy);
    await chooseOption("Tipo de ação", "Abrir site");
    await chooseOption("Tipo de ação", "Atalho de teclado");
    expect(onValidity).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("button", { name: "Ctrl" })).toHaveAttribute("aria-pressed", "true");
  });
});

import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createFakeServer, device, FAKE_PIN } from "./fake-api";
import { renderApp } from "./render-app";

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

async function openDevices(server = createFakeServer({ devices: [device()] })) {
  await renderApp("/dispositivos", server);
  await screen.findByRole("heading", { name: "Perto. Local. Conectado." });
  return server;
}

describe("devices", () => {
  it("shows the server and each phone as they are", async () => {
    await openDevices(
      createFakeServer({
        devices: [device(), device({ id: "device-2", name: "Moto G", online: false })],
      }),
    );
    expect(await screen.findByText("PC-DA-SALA")).toBeInTheDocument();
    expect(screen.getByText("192.168.0.10")).toBeInTheDocument();
    const online = within(await screen.findByRole("article", { name: "Galaxy A10" }));
    expect(online.getByText("Conectado")).toBeInTheDocument();
    const offline = within(screen.getByRole("article", { name: "Moto G" }));
    expect(offline.getByText("Desconectado")).toBeInTheDocument();
    expect(offline.getByText("há 5 minutos")).toBeInTheDocument();
    expect(offline.getByText("01/12/2026")).toBeInTheDocument();
  });

  it("shows the phone as disconnected while the server is off", async () => {
    const server = await openDevices();
    const card = within(await screen.findByRole("article", { name: "Galaxy A10" }));
    expect(card.getByText("Conectado")).toBeInTheDocument();
    act(() => server.emit((listener) => listener.onStatus("offline")));
    expect(await card.findByText("Desconectado")).toBeInTheDocument();
    act(() => server.emit((listener) => listener.onStatus("connected")));
    expect(await card.findByText("Conectado")).toBeInTheDocument();
  });

  it("renames a phone", async () => {
    const { api } = await openDevices();
    await screen.findByRole("article", { name: "Galaxy A10" });
    press("Renomear");
    fireEvent.change(await screen.findByLabelText("Nome do aparelho"), {
      target: { value: "Celular da sala" },
    });
    press("Salvar");
    expect(await screen.findByRole("article", { name: "Celular da sala" })).toBeInTheDocument();
    expect(api.renameDevice).toHaveBeenCalledWith("device-1", "Celular da sala");
  });

  it("removes a phone only after confirming", async () => {
    const { api } = await openDevices();
    await screen.findByRole("article", { name: "Galaxy A10" });
    press("Remover");
    expect(api.revokeDevice).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Remover" }));
    expect(await screen.findByText("Nenhum aparelho conectado ainda")).toBeInTheDocument();
    expect(api.revokeDevice).toHaveBeenCalledWith("device-1");
  });
});

describe("pairing", () => {
  afterEach(() => vi.useRealTimers());

  it("shows the QR code and closes when the phone scans it", async () => {
    const server = await openDevices(createFakeServer());
    press("Conectar aparelho");
    expect(await screen.findByText(/Vale por mais 2:00|Vale por mais 1:59/)).toBeInTheDocument();
    expect(screen.getByText("O celular vai se conectar a 192.168.0.10:3737")).toBeInTheDocument();

    server.state.devices = [device({ name: "Galaxy A10 novo" })];
    server.emit((listener) => listener.onDevicesChanged());
    expect(await screen.findByText("Galaxy A10 novo conectado")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("offers another code when the time is over", async () => {
    const { api } = await openDevices(createFakeServer());
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date", "setInterval", "clearInterval"] });
    press("Conectar aparelho");
    await screen.findByText(/Vale por mais/);
    act(() => void vi.advanceTimersByTime(121_000));
    expect(await screen.findByText("Este código venceu.")).toBeInTheDocument();
    press("Gerar outro");
    expect(await screen.findByText(/Vale por mais/)).toBeInTheDocument();
    expect(api.createPairing).toHaveBeenCalledTimes(2);
  });
});

describe("settings", () => {
  async function openSettings() {
    const server = createFakeServer();
    await renderApp("/configuracoes", server);
    await screen.findByRole("heading", { name: "Do seu jeito, sem complicação" });
    return server;
  }
  const fill = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });

  it("changes the PIN", async () => {
    const { api } = await openSettings();
    fill("PIN atual", FAKE_PIN);
    fill("Novo PIN", "654321");
    fill("Repita o PIN", "654321");
    press("Trocar PIN");
    expect(await screen.findByText("PIN trocado")).toBeInTheDocument();
    expect(api.changePin).toHaveBeenCalledWith({ currentPin: FAKE_PIN, newPin: "654321" });
    expect(screen.getByLabelText("PIN atual")).toHaveValue("");
  });

  it("refuses a wrong current PIN without leaving the app", async () => {
    await openSettings();
    fill("PIN atual", "999999");
    fill("Novo PIN", "654321");
    fill("Repita o PIN", "654321");
    press("Trocar PIN");
    expect(await screen.findByRole("alert")).toHaveTextContent("PIN incorreto.");
  });

  it("leaves the app", async () => {
    await openSettings();
    press("Sair");
    expect(await screen.findByRole("heading", { name: "Entre com o seu PIN" })).toBeInTheDocument();
  });

  it("exports the pages, the custom buttons and the favorites", async () => {
    await openSettings();
    const files: Blob[] = [];
    URL.createObjectURL = (blob) => {
      files.push(blob as Blob);
      return "blob:backup";
    };
    URL.revokeObjectURL = () => {};
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    press("Exportar backup");
    expect(click).toHaveBeenCalledOnce();
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(files[0]!);
    });
    const backup = JSON.parse(text) as { pages: unknown[]; customButtons: []; favorites: [] };
    expect(backup.pages).toHaveLength(2);
    expect(backup).toMatchObject({ customButtons: [], favorites: [] });
    click.mockRestore();
  });
});

import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/api/api-error";
import { createFakeServer, device, LINK_CODE, pc } from "./fake-api";
import { renderApp } from "./render-app";

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const card = async (name: string) => within(await screen.findByRole("article", { name }));

async function openDevices(server = createFakeServer({ devices: [device()] })) {
  await renderApp("/dispositivos", server);
  await screen.findByRole("heading", { name: "Perto. Local. Conectado." });
  return server;
}

describe("phones", () => {
  it("shows each one as it is", async () => {
    await openDevices(
      createFakeServer({
        devices: [device(), device({ id: "device-2", name: "Moto G", online: false })],
      }),
    );
    expect((await card("Galaxy A10")).getByText("Conectado")).toBeInTheDocument();
    const offline = await card("Moto G");
    expect(offline.getByText("Desconectado")).toBeInTheDocument();
    expect(offline.getByText("há 5 minutos")).toBeInTheDocument();
    expect(offline.getByText("01/12/2026")).toBeInTheDocument();
  });

  it("renames", async () => {
    const { api } = await openDevices();
    await card("Galaxy A10");
    press("Renomear");
    fireEvent.change(await screen.findByLabelText("Nome do celular"), {
      target: { value: "Celular da sala" },
    });
    press("Salvar");
    await card("Celular da sala");
    expect(api.renameDevice).toHaveBeenCalledWith("device-1", "Celular da sala");
  });

  it("removes only after confirming", async () => {
    const { api } = await openDevices();
    await card("Galaxy A10");
    press("Remover");
    expect(api.revokeDevice).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Remover" }));
    expect(await screen.findByText("Nenhum celular conectado ainda")).toBeInTheDocument();
    expect(api.revokeDevice).toHaveBeenCalledWith("device-1");
  });
});

describe("PCs", () => {
  it("shows where each one is on the network", async () => {
    await openDevices(
      createFakeServer({
        pcs: [pc(), pc({ id: "pc-2", name: "Notebook", online: false, host: null, port: null })],
      }),
    );
    const online = await card("PC-DA-SALA");
    expect(online.getByText("Conectado")).toBeInTheDocument();
    expect(online.getByText("192.168.0.10:3737")).toBeInTheDocument();
    expect(online.getByText("0.2.0")).toBeInTheDocument();
    expect((await card("Notebook")).getByText("Sem rede local")).toBeInTheDocument();
  });

  it("follows what the cloud announces", async () => {
    const server = await openDevices(createFakeServer({ pcs: [pc({ online: false })] }));
    expect((await card("PC-DA-SALA")).getByText("Desconectado")).toBeInTheDocument();

    server.state.pcs = [pc()];
    act(() => server.emit((listener) => listener.onConnectionsChanged()));

    expect(await (await card("PC-DA-SALA")).findByText("Conectado")).toBeInTheDocument();
  });

  it("unlinks only after confirming", async () => {
    const { api } = await openDevices(createFakeServer({ pcs: [pc()] }));
    await card("PC-DA-SALA");
    press("Desvincular");
    expect(api.unlinkPc).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Desvincular" }));
    expect(await screen.findByText("Nenhum PC vinculado ainda")).toBeInTheDocument();
    expect(api.unlinkPc).toHaveBeenCalledWith("pc-1");
  });
});

describe("linking a PC", () => {
  const CONFIRM = "É o meu PC, vincular";

  it("asks to compare the code before linking", async () => {
    const { server } = await renderApp(`/vincular#codigo=${LINK_CODE}`);
    await screen.findByRole("heading", { name: "Vincular “PC-DA-SALA”?" });
    expect(screen.getByText(LINK_CODE)).toBeInTheDocument();
    expect(server.api.approvePcLink).not.toHaveBeenCalled();

    press(CONFIRM);

    await screen.findByRole("heading", { name: "PC vinculado" });
    expect(server.api.approvePcLink).toHaveBeenCalledExactlyOnceWith(LINK_CODE);
  });

  it("accepts the code typed by hand, in any format", async () => {
    const { server } = await renderApp("/vincular");
    await screen.findByRole("heading", { name: "Vincular um PC" });
    const type = (code: string) => {
      fireEvent.change(screen.getByLabelText("Código do PC"), { target: { value: code } });
      press("Continuar");
    };

    type("abc");
    expect(await screen.findByRole("alert")).toHaveTextContent("8 letras e números");
    expect(server.api.findPcLink).not.toHaveBeenCalled();

    type("zzzz 2222");
    expect(await screen.findByText(/não existe ou venceu/)).toBeInTheDocument();

    type("abcd 2345");
    await screen.findByRole("heading", { name: "Vincular “PC-DA-SALA”?" });
  });

  it("says when the code expires before the answer", async () => {
    const server = createFakeServer();
    server.api.approvePcLink.mockRejectedValue(new ApiError("PAIRING_INVALID"));
    await renderApp(`/vincular#codigo=${LINK_CODE}`, server);
    await screen.findByRole("heading", { name: "Vincular “PC-DA-SALA”?" });

    press(CONFIRM);

    expect(await screen.findByRole("alert")).toHaveTextContent("não existe ou venceu");
  });
});

describe("phone login", () => {
  afterEach(() => vi.useRealTimers());

  it("shows the QR code and closes when the phone scans it", async () => {
    const server = await openDevices(createFakeServer());
    press("Conectar celular");
    expect(await screen.findByText(/Vale por mais 2:00|Vale por mais 1:59/)).toBeInTheDocument();
    expect(screen.getByText(/Não mostre para outras pessoas/)).toBeInTheDocument();

    server.state.devices = [device({ name: "Galaxy A10 novo" })];
    act(() => server.emit((listener) => listener.onConnectionsChanged()));
    expect(await screen.findByText("Galaxy A10 novo conectado")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("offers another code when the time is over", async () => {
    const { api } = await openDevices(createFakeServer());
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["Date", "setInterval", "clearInterval"] });
    press("Conectar celular");
    await screen.findByText(/Vale por mais/);
    act(() => void vi.advanceTimersByTime(121_000));
    expect(await screen.findByText("Este código venceu.")).toBeInTheDocument();
    press("Gerar outro");
    expect(await screen.findByText(/Vale por mais/)).toBeInTheDocument();
    expect(api.createDeviceLogin).toHaveBeenCalledTimes(2);
  });
});

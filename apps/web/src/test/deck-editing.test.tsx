import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/api-error";
import { LIBRARY_DRAG_TYPE } from "@/lib/deck";
import { createFakeServer } from "./fake-api";
import { chooseOption, renderApp } from "./render-app";

const grid = () => within(screen.getByRole("region", { name: "Visualização do Deck" }));
const gridButton = (name: RegExp) => grid().getByRole("button", { name });
const nameField = () => screen.getByLabelText("Nome do botão");
const typeName = (value: string) => fireEvent.change(nameField(), { target: { value } });

async function openDeck(server = createFakeServer()) {
  await renderApp("/deck", server);
  await screen.findByRole("heading", { name: "Construa seu Deck" });
  return server;
}

const dataTransfer = (data: Record<string, string> = {}) => ({
  getData: (type: string) => data[type] ?? "",
  setData: () => {},
});

describe("editing a button", () => {
  it("shows the new name at once and saves a single time after the pause", async () => {
    const { api, state } = await openDeck();
    typeName("Nav");
    typeName("Navegador");
    expect(gridButton(/^Navegador:/)).toBeInTheDocument();
    expect(screen.getByText("Salvando…")).toBeInTheDocument();
    expect(api.updateButton).not.toHaveBeenCalled();

    await waitFor(() => expect(screen.getByText("Salvo")).toBeInTheDocument());
    expect(api.updateButton).toHaveBeenCalledExactlyOnceWith("main-1", { label: "Navegador" });
    expect(state.layout.pages[0]?.buttons[0]?.label).toBe("Navegador");
  });

  it("goes back to the saved name when the server refuses", async () => {
    const { api } = await openDeck();
    api.updateButton.mockRejectedValueOnce(new ApiError("INTERNAL_ERROR"));
    typeName("Navegador");
    expect(await screen.findByText("A mudança não foi salva")).toBeInTheDocument();
    expect(gridButton(/^Chrome:/)).toBeInTheDocument();
    expect(nameField()).toHaveValue("Chrome");
  });

  it("never sends an empty name", async () => {
    const { api } = await openDeck();
    typeName("  ");
    expect(screen.getByText("O botão precisa de um nome.")).toBeInTheDocument();
    expect(gridButton(/^Chrome:/)).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(api.updateButton).not.toHaveBeenCalled();
  });

  it("shows a change made in another browser", async () => {
    const { api, emit } = await openDeck();
    await api.updateButton("main-2", { label: "Conversa" });
    emit((listener) => listener.onLayoutChanged(99));
    await waitFor(() => expect(gridButton(/^Conversa:/)).toBeInTheDocument());
  });

  it("keeps what is being typed when the deck reloads", async () => {
    const { emit } = await openDeck();
    typeName("Navegador");
    emit((listener) => listener.onLayoutChanged(99));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(nameField()).toHaveValue("Navegador");
    expect(gridButton(/^Navegador:/)).toBeInTheDocument();
  });

  it("changes the action only when it is complete", async () => {
    const { api } = await openDeck();
    await chooseOption("Tipo de ação", "Abrir site");
    expect(screen.getByText(/Até lá, o botão continua como estava/)).toBeInTheDocument();
    const url = screen.getByLabelText("Endereço do site");
    fireEvent.change(url, { target: { value: "exemplo" } });
    expect(screen.getByText("Comece com http:// ou https://.")).toBeInTheDocument();
    fireEvent.change(url, { target: { value: "https://exemplo.com" } });
    await waitFor(() =>
      expect(api.updateButton).toHaveBeenCalledExactlyOnceWith("main-1", {
        action: { type: "open_url", url: "https://exemplo.com" },
      }),
    );
  });

  it("saves the pending edit before testing the action", async () => {
    const { api } = await openDeck();
    typeName("Navegador");
    fireEvent.click(screen.getByRole("button", { name: "Testar agora" }));
    expect(await screen.findByText("“Navegador” funcionou")).toBeInTheDocument();
    const [saved] = api.updateButton.mock.invocationCallOrder;
    const [tested] = api.testButton.mock.invocationCallOrder;
    expect(saved).toBeLessThan(tested!);
  });

  it("explains why the test failed", async () => {
    const { api } = await openDeck();
    api.testButton.mockResolvedValueOnce({ ok: false, errorCode: "ACTION_FAILED", durationMs: 5 });
    fireEvent.click(screen.getByRole("button", { name: "Testar agora" }));
    expect(await screen.findByText("“Chrome” não funcionou")).toBeInTheDocument();
    expect(screen.getByText("O Windows não conseguiu executar a ação.")).toBeInTheDocument();
  });
});

describe("the grid", () => {
  it("swaps two buttons when dragging one over the other", async () => {
    const { api, state } = await openDeck();
    fireEvent.dragStart(gridButton(/^Chrome:/), { dataTransfer: dataTransfer() });
    fireEvent.drop(gridButton(/^Discord:/), { dataTransfer: dataTransfer() });
    const names = () =>
      grid()
        .getAllByRole("button")
        .map((button) => button.textContent);
    await waitFor(() => expect(names().slice(0, 2)).toEqual(["Discord", "Chrome"]));
    expect(api.moveButton).toHaveBeenCalledWith("main-1", { pageId: "main", row: 0, col: 1 });
    expect(state.layout.pages[0]?.buttons.find(({ id }) => id === "main-1")?.col).toBe(1);
  });

  it("removes a button and fills the space with one from the library", async () => {
    const { api } = await openDeck();
    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    fireEvent.click(await screen.findByRole("button", { name: "Remover botão" }));
    const empty = await screen.findByRole("button", { name: "Adicionar botão na posição 1" });
    await waitFor(() => expect(api.deleteButton).toHaveBeenCalledWith("main-1"));

    fireEvent.click(empty);
    fireEvent.click(await screen.findByRole("button", { name: /Notion/ }));
    await waitFor(() => expect(gridButton(/^Notion:/)).toBeInTheDocument());
    expect(api.createButton).toHaveBeenCalledWith(
      "main",
      expect.objectContaining({ label: "Notion", libraryKey: "notion", row: 0, col: 0 }),
    );
  });

  it("accepts a library card dropped on an empty cell", async () => {
    const server = createFakeServer();
    server.state.layout.pages[0]!.buttons.pop();
    const { api } = await openDeck(server);
    fireEvent.drop(screen.getByRole("button", { name: "Adicionar botão na posição 12" }), {
      dataTransfer: dataTransfer({ [LIBRARY_DRAG_TYPE]: "slack" }),
    });
    await waitFor(() => expect(gridButton(/^Slack:/)).toBeInTheDocument());
    expect(api.createButton.mock.calls[0]?.[1]).toMatchObject({ row: 2, col: 3 });
  });

  it("says when the page is full", async () => {
    const { api } = await openDeck();
    fireEvent.click(screen.getByRole("button", { name: "Duplicar" }));
    expect(await screen.findByText("Esta página está cheia")).toBeInTheDocument();
    expect(api.createButton).not.toHaveBeenCalled();
  });

  it("asks for the address before creating a button from a template", async () => {
    const server = createFakeServer();
    server.state.layout.pages[0]!.buttons.pop();
    const { api } = await openDeck(server);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar botão" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Abrir site/ }));
    await screen.findByRole("heading", { name: "Qual site abrir?" });

    const submit = () => fireEvent.click(screen.getByRole("button", { name: "Adicionar ao Deck" }));
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("Comece com http://");
    fireEvent.change(document.querySelector("#template-target")!, {
      target: { value: "https://exemplo.com" },
    });
    fireEvent.change(document.querySelector("#template-label")!, { target: { value: "Exemplo" } });
    submit();
    await waitFor(() => expect(gridButton(/^Exemplo:/)).toBeInTheDocument());
    expect(api.createButton.mock.calls[0]?.[1]).toMatchObject({
      label: "Exemplo",
      action: { type: "open_url", url: "https://exemplo.com" },
    });
  });
});

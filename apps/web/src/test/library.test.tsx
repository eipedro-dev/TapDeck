import { LIBRARY, type LibraryItem } from "@tapdeck/shared";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/api-error";
import { createFakeServer } from "./fake-api";
import { chooseOption, renderApp } from "./render-app";

const custom: LibraryItem = {
  key: "custom-1",
  name: "Daily",
  description: "Entra na reunião",
  category: "tools",
  icon: { kind: "builtin", key: "video" },
  color: "#2457A7",
  gradient: false,
  action: { type: "open_url", url: "https://exemplo.com/daily" },
  template: null,
  custom: true,
  favorite: false,
};

const cards = () => screen.getAllByRole("article");
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

describe("library", () => {
  async function openLibrary(server = createFakeServer()) {
    await renderApp("/biblioteca", server);
    await screen.findByRole("heading", { name: "Uma ação para cada toque" });
    return server;
  }

  it("shows the default buttons with real counts", async () => {
    await openLibrary(createFakeServer({ library: [...LIBRARY, custom] }));
    expect(cards()).toHaveLength(LIBRARY.length);
    expect(screen.getByText(`${LIBRARY.length} MODELOS`)).toBeInTheDocument();
    const games = LIBRARY.filter((item) => item.category === "games");
    press(`Jogos e streaming ${games.length}`);
    expect(cards()).toHaveLength(games.length);
  });

  it("searches and offers to clear the filters when nothing is found", async () => {
    await openLibrary();
    const search = screen.getByPlaceholderText(/Buscar por aplicativo/);
    fireEvent.change(search, { target: { value: "valorant" } });
    expect(cards()).toHaveLength(1);
    fireEvent.change(search, { target: { value: "não existe" } });
    press("Limpar filtros");
    expect(cards()).toHaveLength(LIBRARY.length);
  });

  it("saves favorites on the server", async () => {
    const { api, state } = await openLibrary();
    fireEvent.click(screen.getByLabelText("Favoritar Spotify"));
    expect(await screen.findByLabelText("Remover Spotify dos favoritos")).toBeInTheDocument();
    await waitFor(() => expect(api.setFavorite).toHaveBeenCalledWith("spotify", true));
    expect(state.library.find((item) => item.key === "spotify")?.favorite).toBe(true);
    press(/^Favoritos/);
    expect(cards()).toHaveLength(1);
  });

  it("undoes the favorite when the server refuses", async () => {
    const { api } = await openLibrary();
    api.setFavorite.mockRejectedValueOnce(new ApiError("INTERNAL_ERROR"));
    fireEvent.click(screen.getByLabelText("Favoritar Spotify"));
    expect(await screen.findByText("A mudança não foi salva")).toBeInTheDocument();
    expect(screen.getByLabelText("Favoritar Spotify")).toBeInTheDocument();
  });

  it("adds to the page in use and confirms on the card", async () => {
    const server = createFakeServer();
    server.state.layout.pages[0]!.buttons.pop();
    const { api } = await openLibrary(server);
    const card = cards().find((entry) => within(entry).queryByText("Notion"))!;
    fireEvent.click(within(card).getByRole("button", { name: "Adicionar ao meu Deck" }));
    expect(await within(card).findByText("Adicionado")).toBeInTheDocument();
    expect(api.createButton).toHaveBeenCalledWith("main", expect.objectContaining({ col: 3 }));
  });
});

describe("custom buttons", () => {
  async function openCustom(library: LibraryItem[] = [...LIBRARY, custom]) {
    const server = createFakeServer({ library });
    await renderApp("/personalizados", server);
    await screen.findByRole("heading", { name: "Feitos por você, para você" });
    return server;
  }

  it("creates one, and only with every field complete", async () => {
    const { api } = await openCustom([...LIBRARY]);
    press("Criar botão");
    await screen.findByRole("heading", { name: "Criar botão personalizado" });
    const dialog = within(screen.getByRole("dialog"));
    const submit = dialog.getByRole("button", { name: "Criar botão" });

    fireEvent.change(dialog.getByLabelText("Nome do botão"), { target: { value: "" } });
    expect(submit).toBeDisabled();
    fireEvent.change(dialog.getByLabelText("Nome do botão"), { target: { value: "Reunião" } });
    await chooseOption("Tipo de ação", "Abrir site");
    expect(submit).toBeDisabled();
    fireEvent.change(dialog.getByLabelText("Endereço do site"), {
      target: { value: "https://exemplo.com" },
    });
    expect(submit).toBeEnabled();

    fireEvent.click(submit);
    expect(await screen.findByRole("heading", { name: "Reunião" })).toBeInTheDocument();
    expect(api.createLibraryItem).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Reunião",
        category: "tools",
        action: { type: "open_url", url: "https://exemplo.com" },
      }),
    );
  });

  it("edits one", async () => {
    const { api } = await openCustom();
    press("Editar");
    const dialog = within(await screen.findByRole("dialog"));
    fireEvent.change(dialog.getByLabelText("Descrição"), { target: { value: "Reunião da manhã" } });
    fireEvent.click(dialog.getByRole("button", { name: "Salvar alterações" }));
    expect(await screen.findByText("Reunião da manhã")).toBeInTheDocument();
    const [key, input] = api.updateLibraryItem.mock.calls[0]!;
    expect(key).toBe("custom-1");
    expect(input).not.toHaveProperty("key");
    expect(input).not.toHaveProperty("favorite");
  });

  it("keeps the dialog open when the server refuses", async () => {
    const { api } = await openCustom();
    api.updateLibraryItem.mockRejectedValueOnce(new ApiError("INTERNAL_ERROR"));
    press("Editar");
    const dialog = within(await screen.findByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Salvar alterações" }));
    expect(await screen.findByText("A mudança não foi salva")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("duplicates and deletes", async () => {
    const { state } = await openCustom();
    press("Duplicar");
    expect(await screen.findByRole("heading", { name: "Daily cópia" })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Excluir" })[0]!);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir botão" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Daily" })).toBeNull());
    expect(state.library.filter((item) => item.custom).map((item) => item.name)).toEqual([
      "Daily cópia",
    ]);
  });
});

import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/api-error";
import { createFakeServer } from "./fake-api";
import { renderApp } from "./render-app";

const titles = () => screen.getAllByRole("heading", { level: 3 }).map((title) => title.textContent);
const card = (name: string) =>
  within(screen.getByRole("heading", { level: 3, name }).closest("article")!);

async function openPages() {
  const server = createFakeServer();
  await renderApp("/paginas", server);
  await screen.findByRole("heading", { name: "Um Deck para cada momento" });
  return server;
}

async function submitName(name: string) {
  fireEvent.change(await screen.findByLabelText("Nome da página"), { target: { value: name } });
  fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
}

describe("pages", () => {
  it("creates a page and opens it", async () => {
    const { api } = await openPages();
    fireEvent.click(screen.getByRole("button", { name: "Nova página" }));
    await submitName("Reuniões");
    await waitFor(() => expect(titles()).toEqual(["Principal", "Mídia", "Reuniões"]));
    expect(api.createPage).toHaveBeenCalledWith({ name: "Reuniões" });
    expect(await card("Reuniões").findByText("Em uso")).toBeInTheDocument();
    expect(card("Reuniões").getByText("0 de 12 botões")).toBeInTheDocument();
  });

  it("renames a page", async () => {
    const { api } = await openPages();
    fireEvent.click(card("Mídia").getByRole("button", { name: "Renomear" }));
    await submitName("Música");
    await waitFor(() => expect(titles()).toEqual(["Principal", "Música"]));
    expect(api.updatePage).toHaveBeenCalledWith("media", { name: "Música" });
  });

  it("duplicates a page with its buttons", async () => {
    const { api } = await openPages();
    fireEvent.click(card("Mídia").getByRole("button", { name: "Duplicar" }));
    await waitFor(() => expect(titles()).toContain("Mídia cópia"));
    expect(api.createPage).toHaveBeenCalledWith({ name: "Mídia cópia", copyFrom: "media" });
    expect(card("Mídia cópia").getByText("12 de 12 botões")).toBeInTheDocument();
  });

  it("reorders at once and goes back when the server refuses", async () => {
    const { api } = await openPages();
    let refuse = () => {};
    api.reorderPages.mockImplementationOnce(
      () => new Promise((_resolve, reject) => (refuse = () => reject(new ApiError("CONFLICT")))),
    );
    fireEvent.click(card("Mídia").getByRole("button", { name: "Mover para a esquerda" }));
    await waitFor(() => expect(titles()).toEqual(["Mídia", "Principal"]));
    refuse();
    expect(await screen.findByText("A mudança não foi salva")).toBeInTheDocument();
    await waitFor(() => expect(titles()).toEqual(["Principal", "Mídia"]));
    expect(api.reorderPages).toHaveBeenCalledWith({ ids: ["media", "main"] });
  });

  it("deletes a page after confirming, but never the last one", async () => {
    const { api } = await openPages();
    const remove = async (name: string) => {
      fireEvent.click(card(name).getByRole("button", { name: "Excluir" }));
      fireEvent.click(await screen.findByRole("button", { name: "Excluir página" }));
    };
    await remove("Mídia");
    await waitFor(() => expect(titles()).toEqual(["Principal"]));
    await remove("Principal");
    expect(await screen.findByText("Mantenha pelo menos uma página")).toBeInTheDocument();
    expect(api.deletePage).toHaveBeenCalledExactlyOnceWith("media");
  });
});

import { LIBRARY } from "@tapdeck/shared";
import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { activity, createFakeServer, device } from "./fake-api";
import { renderApp } from "./render-app";

async function renderDashboard(server = createFakeServer()) {
  await renderApp("/", server);
  await screen.findByText("Últimas ações");
}

const following = (a: Node, b: Node) =>
  !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("Dashboard layout", () => {
  it("places the library shortcuts right below the recent activity, in the same column", async () => {
    await renderDashboard();
    const activity = screen.getByText("Últimas ações").closest("section")!;
    const shortcuts = screen.getByRole("region", { name: "Atalhos da biblioteca" });
    const explore = screen.getByRole("link", { name: /Explorar biblioteca/ });
    const create = screen.getByRole("link", { name: /Criar botão personalizado/ });

    expect(shortcuts.parentElement).toBe(activity.parentElement);
    expect(activity.nextElementSibling).toBe(shortcuts);
    expect(shortcuts).toContainElement(explore);
    expect(shortcuts).toContainElement(create);
    expect(following(activity, explore)).toBe(true);
    expect(following(explore, create)).toBe(true);
  });

  it("does not keep the shortcuts as a separate full-width row after the grid", async () => {
    await renderDashboard();
    const shortcuts = screen.getByRole("region", { name: "Atalhos da biblioteca" });
    const page = screen.getByText("Tudo pronto para o seu próximo toque.").closest("div.mx-auto")!;
    expect(shortcuts.parentElement?.parentElement?.parentElement).toBe(page);
    expect(page.lastElementChild).not.toBe(shortcuts);
  });

  it("keeps the shortcuts after the main card in reading order on narrow screens", async () => {
    await renderDashboard();
    const main = screen.getByText("CONTINUE DE ONDE PAROU").closest("section")!;
    const shortcuts = screen.getByRole("region", { name: "Atalhos da biblioteca" });
    expect(following(main, shortcuts)).toBe(true);
  });

  it("uses responsive classes: one column by default, side by side on tablets, stacked beside the grid on wide screens", async () => {
    await renderDashboard();
    const shortcuts = screen.getByRole("region", { name: "Atalhos da biblioteca" });
    expect(shortcuts.className).toContain("md:grid-cols-2");
    expect(shortcuts.className).toContain("xl:grid-cols-1");
    const grid = shortcuts.parentElement!.parentElement!;
    expect(grid.className).toContain("xl:grid-cols-[");
    expect(grid.className).not.toMatch(/(^|\s)grid-cols-/);
  });

  it("shows what the server reports instead of fixed text", async () => {
    await renderDashboard(createFakeServer({ devices: [device({ name: "Celular da sala" })] }));
    expect(
      screen.getByText(`${LIBRARY.length} ações prontas para usar e adaptar.`),
    ).toBeInTheDocument();
    expect(await screen.findByText("Porta 3737")).toBeInTheDocument();
    expect(await screen.findByText("V 0.1.0")).toBeInTheDocument();
    expect(await screen.findAllByText("Celular da sala")).not.toHaveLength(0);
  });

  it("invites to connect a phone while there is none", async () => {
    await renderDashboard();
    expect(screen.getByText(/Conecte o celular para começar a usar/)).toBeInTheDocument();
    expect(screen.getByText("Desconectado")).toBeInTheDocument();
  });

  it("lists the latest presses with the device, the result and how long ago", async () => {
    await renderDashboard(
      createFakeServer({
        activity: [
          activity(),
          activity({ id: 2, buttonLabel: "Steam", ok: false, errorCode: "ACTION_FAILED" }),
          activity({ id: 3, buttonLabel: "Mudo", deviceName: null, deviceId: null }),
        ],
      }),
    );
    const card = within(screen.getByText("Últimas ações").closest("section")!);
    expect(await card.findByText("Chrome")).toBeInTheDocument();
    expect(card.getByText("Galaxy A10")).toBeInTheDocument();
    expect(card.getByText("Galaxy A10 · não funcionou")).toBeInTheDocument();
    expect(card.getByText("Teste pela central")).toBeInTheDocument();
    expect(card.getAllByText("há 5 minutos")).toHaveLength(3);
  });

  it("explains the empty activity list", async () => {
    await renderDashboard();
    expect(screen.getByText(/Nenhum toque ainda/)).toBeInTheDocument();
  });
});

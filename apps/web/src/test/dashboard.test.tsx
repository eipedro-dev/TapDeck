import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { LIBRARY } from "@/lib/deck-data";
import { routeTree } from "@/routeTree.gen";

async function renderDashboard() {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/"] }),
    context: { queryClient: new QueryClient() },
  });
  await router.load();
  render(<RouterProvider router={router} />);
  await screen.findByText("Últimas ações");
}

const following = (a: Node, b: Node) =>
  !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("Dashboard layout", () => {
  beforeEach(() => window.localStorage.clear());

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

  it("shows real values instead of fixed text", async () => {
    await renderDashboard();
    expect(
      screen.getByText(`${LIBRARY.length} ações prontas para usar e adaptar.`),
    ).toBeInTheDocument();
    expect(screen.getByText("Porta 3737")).toBeInTheDocument();
  });
});

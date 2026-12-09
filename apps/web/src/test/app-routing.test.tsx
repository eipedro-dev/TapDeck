import { QueryClient } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  rootRouteId,
  RouterProvider,
} from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("provides a visible navigation link that opens settings", async () => {
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: ["/"] }),
      context: { queryClient: new QueryClient() },
    });
    await router.load();

    render(<RouterProvider router={router} />);

    const settingsLink = await screen.findByRole("link", { name: "Configurações" });
    expect(settingsLink).toHaveAttribute("href", "/configuracoes");

    await router.navigate({ to: "/configuracoes" });
    expect(
      await screen.findByRole("heading", { name: "Do seu jeito, sem complicação" }),
    ).toBeInTheDocument();
  });
});

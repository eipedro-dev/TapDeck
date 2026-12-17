import { rootRouteId } from "@tanstack/react-router";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getRouter } from "@/router";
import { createFakeServer } from "./fake-api";
import { renderApp } from "./render-app";

describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = getRouter({ services: createFakeServer().services });
    expect(router.matchRoutes("/").at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("provides a visible navigation link that opens settings", async () => {
    const { router } = await renderApp("/");

    const settingsLink = await screen.findByRole("link", { name: "Configurações" });
    expect(settingsLink).toHaveAttribute("href", "/configuracoes");

    await router.navigate({ to: "/configuracoes" });
    expect(
      await screen.findByRole("heading", { name: "Do seu jeito, sem complicação" }),
    ).toBeInTheDocument();
  });

  it("shows the not found page inside the app", async () => {
    await renderApp("/nao-existe");
    expect(await screen.findByText("Esta página saiu do Deck.")).toBeInTheDocument();
  });
});

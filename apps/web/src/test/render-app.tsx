import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { getRouter } from "@/router";
import { createFakeServer, type FakeServer } from "./fake-api";

/** Abre a central inteira em uma rota, ligada a um servidor em memória. */
export async function renderApp(path: string, server: FakeServer = createFakeServer()) {
  const router = getRouter({
    services: server.services,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  const view = render(<RouterProvider router={router as never} />);
  return { ...view, router, server };
}

/** Escolhe uma opção em um Select do Radix, que no jsdom só abre pelo teclado. */
export async function chooseOption(label: string, option: string) {
  fireEvent.keyDown(screen.getByRole("combobox", { name: label }), { key: "Enter" });
  fireEvent.keyDown(await screen.findByRole("option", { name: option }), { key: "Enter" });
}

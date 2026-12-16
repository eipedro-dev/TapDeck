import type { Layout, MoveButtonInput, Page, UpdateButtonInput } from "@tapdeck/shared";

// O resultado esperado de cada mudança, mostrado antes de o servidor responder.

/** O contrato tipa os campos opcionais com `undefined`, mas uma mudança só traz o que mudou. */
export const applyUpdates = <T extends object, U extends object>(item: T, updates: U): T & U =>
  Object.assign({}, item, updates);

const mapPages = (layout: Layout, change: (page: Page) => Page): Layout => ({
  ...layout,
  pages: layout.pages.map(change),
});

export const withButtonEdits = (
  layout: Layout,
  edits: Readonly<Record<string, UpdateButtonInput>>,
): Layout =>
  mapPages(layout, (page) => ({
    ...page,
    buttons: page.buttons.map((button) => applyUpdates(button, edits[button.id] ?? {})),
  }));

export const withoutButton = (layout: Layout, id: string): Layout =>
  mapPages(layout, (page) => ({
    ...page,
    buttons: page.buttons.filter((button) => button.id !== id),
  }));

/** Move; se a célula estiver ocupada, os dois trocam de lugar, como faz o servidor. */
export function withMovedButton(layout: Layout, id: string, target: MoveButtonInput): Layout {
  const all = layout.pages.flatMap((page) => page.buttons);
  const moved = all.find((button) => button.id === id);
  if (!moved) return layout;
  const { pageId, row, col } = moved;
  const next = all.map((button) => {
    if (button.id === id) return { ...button, ...target };
    const isTarget =
      button.pageId === target.pageId && button.row === target.row && button.col === target.col;
    return isTarget ? { ...button, pageId, row, col } : button;
  });
  return mapPages(layout, (page) => ({
    ...page,
    buttons: next.filter((button) => button.pageId === page.id),
  }));
}

export const withRenamedPage = (layout: Layout, id: string, name: string): Layout =>
  mapPages(layout, (page) => (page.id === id ? { ...page, name } : page));

export const withoutPage = (layout: Layout, id: string): Layout => ({
  ...layout,
  pages: layout.pages.filter((page) => page.id !== id),
});

/** Troca a página com a vizinha. Na ponta, não muda nada. */
export function withSwappedPages(layout: Layout, id: string, direction: -1 | 1): Layout {
  const pages = [...layout.pages];
  const index = pages.findIndex((page) => page.id === id);
  const [page, neighbor] = [pages[index], pages[index + direction]];
  if (!page || !neighbor) return layout;
  pages[index] = neighbor;
  pages[index + direction] = page;
  return { ...layout, pages };
}

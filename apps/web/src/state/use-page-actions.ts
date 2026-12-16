import type { Layout, Page } from "@tapdeck/shared";
import { useMemo } from "react";
import { toast } from "sonner";
import { useServices } from "@/api/services";
import { copyName } from "@/lib/deck";
import { withoutPage, withRenamedPage, withSwappedPages } from "@/lib/layout-edits";
import type { ChangeRunner } from "./use-optimistic-change";

const NAME_LIMIT = 32;

interface Options {
  pages: Page[];
  change: ChangeRunner<Layout>;
  setActivePageId: (id: string) => void;
  /** Salva o que ainda está na pausa de digitação. */
  saveEdits: () => Promise<unknown>;
}

export function usePageActions({ pages, change, setActivePageId, saveEdits }: Options) {
  const { api } = useServices();

  return useMemo(
    () => ({
      addPage: async (name: string) => {
        const created = await change({ send: () => api.createPage({ name }) });
        if (!created) return;
        setActivePageId(created.data.id);
        toast.success(`Página “${name}” criada`);
      },

      renamePage: async (id: string, name: string) => {
        const renamed = await change({
          send: () => api.updatePage(id, { name }),
          preview: (layout) => withRenamedPage(layout, id, name),
        });
        if (renamed) toast.success("Página renomeada");
      },

      duplicatePage: async ({ id, name }: Page) => {
        // A cópia é feita no servidor: ele precisa ter as últimas edições.
        await saveEdits();
        const created = await change({
          send: () => api.createPage({ name: copyName(name, NAME_LIMIT), copyFrom: id }),
        });
        if (!created) return;
        setActivePageId(created.data.id);
        toast.success("Página duplicada");
      },

      deletePage: async ({ id, name }: Page) => {
        if (pages.length <= 1) {
          toast.error("Mantenha pelo menos uma página");
          return;
        }
        const deleted = await change({
          send: () => api.deletePage(id),
          preview: (layout) => withoutPage(layout, id),
        });
        if (deleted) toast.success(`Página “${name}” excluída`);
      },

      reorderPage: async (id: string, direction: -1 | 1) => {
        const ids = withSwappedPages({ revision: 0, pages }, id, direction).pages.map(
          (page) => page.id,
        );
        await change({
          send: () => api.reorderPages({ ids }),
          preview: (layout) => withSwappedPages(layout, id, direction),
        });
      },
    }),
    [api, change, pages, saveEdits, setActivePageId],
  );
}

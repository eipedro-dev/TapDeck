import type { CreateLibraryItemInput, LibraryItem } from "@tapdeck/shared";
import { useMemo } from "react";
import { toast } from "sonner";
import { KEYS } from "@/api/queries";
import { useServices } from "@/api/services";
import { copyName } from "@/lib/deck";
import { useOptimisticChange } from "./use-optimistic-change";

const NAME_LIMIT = 24;

type Library = readonly LibraryItem[];

/** Botões personalizados e favoritos. */
export function useLibraryActions(library: Library) {
  const { api } = useServices();
  const change = useOptimisticChange<Library>(KEYS.library);

  return useMemo(() => {
    const create = async (input: CreateLibraryItemInput, message: string) => {
      const created = await change({ send: () => api.createLibraryItem(input) });
      if (created) toast.success(message);
      return created !== null;
    };

    return {
      addCustom: (input: CreateLibraryItemInput) => create(input, "Botão personalizado criado"),

      updateCustom: async (key: string, input: CreateLibraryItemInput) => {
        const saved = await change({ send: () => api.updateLibraryItem(key, input) });
        if (saved) toast.success("Alterações salvas");
        return saved !== null;
      },

      duplicateCustom: async ({
        key,
        template,
        custom,
        favorite,
        action,
        ...item
      }: LibraryItem) => {
        if (!action) return;
        await create({ ...item, action, name: copyName(item.name, NAME_LIMIT) }, "Botão duplicado");
      },

      deleteCustom: async (key: string) => {
        const deleted = await change({
          send: () => api.deleteLibraryItem(key),
          preview: (items) => items.filter((item) => item.key !== key),
        });
        if (deleted) toast.success("Botão personalizado excluído");
      },

      toggleFavorite: async (key: string) => {
        const favorite = !library.find((item) => item.key === key)?.favorite;
        await change({
          send: () => api.setFavorite(key, favorite),
          preview: (items) =>
            items.map((item) => (item.key === key ? { ...item, favorite } : item)),
        });
      },
    };
  }, [api, change, library]);
}

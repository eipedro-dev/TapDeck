import { useIsMutating } from "@tanstack/react-query";
import type {
  Action,
  Button,
  CreateButtonInput,
  Layout,
  LibraryItem,
  Page,
  UpdateButtonInput,
} from "@tapdeck/shared";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { KEYS, useLayout, useLibrary } from "@/api/queries";
import { useServices } from "@/api/services";
import { FullScreenMessage, LoadingScreen } from "@/components/tapdeck/full-screen-message";
import { TemplateDialog } from "@/components/tapdeck/template-dialog";
import { buttonFromItem, copyName, freeSlot, slotCell } from "@/lib/deck";
import { errorMessage } from "@/lib/error-message";
import { withButtonEdits, withMovedButton, withoutButton } from "@/lib/layout-edits";
import { useButtonEdits } from "./use-button-edits";
import { useLibraryActions } from "./use-library-actions";
import { useOptimisticChange } from "./use-optimistic-change";
import { usePageActions } from "./use-page-actions";

const LABEL_LIMIT = 24;

/** Modelo escolhido, esperando o dado que falta: o aplicativo ou o endereço. */
interface TemplateRequest {
  item: LibraryItem;
  finish: (button: { label: string; action: Action } | null) => void;
}

type PageActions = ReturnType<typeof usePageActions>;
type LibraryActions = ReturnType<typeof useLibraryActions>;

interface DeckContextValue extends PageActions, LibraryActions {
  pages: Page[];
  activePage: Page;
  library: readonly LibraryItem[];
  customButtons: LibraryItem[];
  /** Há algo que ainda não chegou ao servidor. */
  saving: boolean;
  setActivePageId: (id: string) => void;
  /** `false` se não coube, se foi cancelado ou se o servidor recusou. */
  addToDeck: (item: LibraryItem, slot?: number) => Promise<boolean>;
  updateDeckItem: (id: string, updates: UpdateButtonInput) => void;
  saveDeckItem: (id: string) => Promise<boolean>;
  duplicateDeckItem: (button: Button) => Promise<boolean>;
  removeDeckItem: (id: string) => Promise<void>;
  moveDeckItem: (id: string, slot: number) => Promise<void>;
}

const DeckContext = createContext<DeckContextValue | null>(null);

/** Carrega o deck e a biblioteca. As telas só aparecem com os dois prontos. */
export function DeckProvider({ children }: { children: ReactNode }) {
  const layout = useLayout();
  const library = useLibrary();

  if (layout.data && library.data) {
    return (
      <LoadedDeckProvider layout={layout.data} library={library.data}>
        {children}
      </LoadedDeckProvider>
    );
  }
  const failed = [layout, library].filter((query) => query.isError);
  if (failed.length === 0) return <LoadingScreen />;
  return (
    <FullScreenMessage
      title="Não foi possível carregar o seu Deck"
      description={errorMessage(failed[0]?.error)}
      onRetry={() => failed.forEach((query) => void query.refetch())}
    />
  );
}

interface LoadedDeckProviderProps {
  layout: Layout;
  library: readonly LibraryItem[];
  children: ReactNode;
}

function LoadedDeckProvider({ layout, library, children }: LoadedDeckProviderProps) {
  const { api } = useServices();
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [template, setTemplate] = useState<TemplateRequest | null>(null);
  const { edits, edit, flush, flushAll, discard } = useButtonEdits();
  const change = useOptimisticChange<Layout>(KEYS.layout);
  const mutating = useIsMutating();

  const pages = useMemo(() => withButtonEdits(layout, edits).pages, [layout, edits]);
  // O servidor nunca deixa o deck sem páginas.
  const activePage = pages.find((page) => page.id === activePageId) ?? pages[0]!;

  const pageActions = usePageActions({ pages, change, setActivePageId, saveEdits: flushAll });
  const libraryActions = useLibraryActions(library);

  const createButton = useCallback(
    async (button: Omit<CreateButtonInput, "row" | "col">, requestedSlot?: number) => {
      const slot = freeSlot(activePage, requestedSlot);
      if (slot === null) {
        toast.error("Esta página está cheia", {
          description: "Remova um botão ou crie uma nova página.",
        });
        return false;
      }
      const created = await change({
        send: () =>
          api.createButton(activePage.id, { ...button, ...slotCell(slot, activePage.cols) }),
      });
      if (!created) return false;
      toast.success(`${button.label} adicionado ao Deck`, {
        description: `${activePage.name} · posição ${slot + 1}`,
      });
      return true;
    },
    [activePage, api, change],
  );

  const addToDeck = useCallback(
    async (item: LibraryItem, slot?: number) => {
      if (item.action) return createButton(buttonFromItem(item, item.action), slot);
      const filled = await new Promise<{ label: string; action: Action } | null>((finish) =>
        setTemplate({ item, finish }),
      );
      setTemplate(null);
      if (!filled) return false;
      return createButton({ ...buttonFromItem(item, filled.action), label: filled.label }, slot);
    },
    [createButton],
  );

  const value = useMemo<DeckContextValue>(
    () => ({
      ...pageActions,
      ...libraryActions,
      pages,
      activePage,
      library,
      customButtons: library.filter((item) => item.custom),
      saving: mutating > 0 || Object.keys(edits).length > 0,
      setActivePageId,
      addToDeck,
      updateDeckItem: edit,
      saveDeckItem: flush,

      duplicateDeckItem: ({ id, pageId, row, col, ...button }) =>
        createButton({ ...button, label: copyName(button.label, LABEL_LIMIT) }),

      removeDeckItem: async (id) => {
        discard(id);
        const removed = await change({
          send: () => api.deleteButton(id),
          preview: (current) => withoutButton(current, id),
        });
        if (removed) toast.success("Botão removido da grade");
      },

      moveDeckItem: async (id, slot) => {
        const target = { pageId: activePage.id, ...slotCell(slot, activePage.cols) };
        await change({
          send: () => api.moveButton(id, target),
          preview: (current) => withMovedButton(current, id, target),
        });
      },
    }),
    [
      pageActions,
      libraryActions,
      pages,
      activePage,
      library,
      mutating,
      edits,
      addToDeck,
      edit,
      flush,
      createButton,
      discard,
      change,
      api,
    ],
  );

  return (
    <DeckContext.Provider value={value}>
      {children}
      {template && (
        <TemplateDialog
          item={template.item}
          onSubmit={(button) => template.finish(button)}
          onCancel={() => template.finish(null)}
        />
      )}
    </DeckContext.Provider>
  );
}

export function useDeck() {
  const context = useContext(DeckContext);
  if (!context) throw new Error("useDeck must be used within DeckProvider");
  return context;
}

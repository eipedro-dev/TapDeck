import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import {
  DECK_SLOTS,
  DEFAULT_CUSTOM,
  DEFAULT_PAGES,
  INITIAL_ACTIVITY,
  instantiateItem,
  moveGridItem,
  type ActivityItem,
  type DeckItem,
  type DeckPage,
  enforceBrandBackground,
  sanitizeItemUpdates,
  LIBRARY,
} from "@/lib/deck-data";

export interface DeckSettings {
  autoConnect: boolean;
  notifications: boolean;
  launchOnStartup: boolean;
  sounds: boolean;
  port: string;
  deviceName: string;
}

interface DeckContextValue {
  pages: DeckPage[];
  activePageId: string;
  activePage: DeckPage;
  customButtons: DeckItem[];
  favorites: string[];
  activity: ActivityItem[];
  settings: DeckSettings;
  hydrated: boolean;
  setActivePageId: (id: string) => void;
  addToDeck: (item: DeckItem, slot?: number) => boolean;
  updateDeckItem: (id: string, updates: Partial<DeckItem>) => void;
  duplicateDeckItem: (slot: number) => void;
  removeDeckItem: (slot: number) => void;
  moveDeckItem: (from: number, to: number) => void;
  addPage: (name: string) => void;
  renamePage: (id: string, name: string) => void;
  duplicatePage: (id: string) => void;
  deletePage: (id: string) => void;
  reorderPage: (id: string, direction: -1 | 1) => void;
  addCustom: (item: DeckItem) => void;
  updateCustom: (id: string, updates: Partial<DeckItem>) => void;
  duplicateCustom: (id: string) => void;
  deleteCustom: (id: string) => void;
  toggleFavorite: (id: string) => void;
  updateSettings: (updates: Partial<DeckSettings>) => void;
  recordActivity: (label: string, detail: string, icon?: string) => void;
}

const DEFAULT_SETTINGS: DeckSettings = {
  autoConnect: true,
  notifications: true,
  launchOnStartup: false,
  sounds: false,
  port: "3737",
  deviceName: "Galaxy A10 de Pedro",
};

const DeckContext = createContext<DeckContextValue | null>(null);
const STORAGE_KEY = "tapdeck-state-v1";

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function clonePages(pages: DeckPage[]) {
  return pages.map((page) => ({ ...page, slots: [...page.slots] }));
}

export function DeckProvider({ children }: { children: ReactNode }) {
  const [pages, setPages] = useState<DeckPage[]>(() => clonePages(DEFAULT_PAGES));
  const [activePageId, setActivePageId] = useState("geral");
  const [customButtons, setCustomButtons] = useState<DeckItem[]>(() =>
    DEFAULT_CUSTOM.map((item) => ({ ...item })),
  );
  const [favorites, setFavorites] = useState<string[]>([
    "chrome",
    "spotify",
    "play-pause",
    "vscode",
    "obs",
    "screenshot",
  ]);
  const [activity, setActivity] = useState<ActivityItem[]>(INITIAL_ACTIVITY);
  const [settings, setSettings] = useState<DeckSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<{
          pages: DeckPage[];
          activePageId: string;
          customButtons: DeckItem[];
          favorites: string[];
          settings: DeckSettings;
        }>;
        if (parsed.pages?.length && parsed.pages.every((page) => page.slots.length === DECK_SLOTS))
          setPages(
            parsed.pages.map((page) => ({
              ...page,
              slots: page.slots.map((item) => (item ? enforceBrandBackground(item) : null)),
            })),
          );
        if (parsed.activePageId) setActivePageId(parsed.activePageId);
        if (parsed.customButtons) setCustomButtons(parsed.customButtons);
        if (parsed.favorites) {
          const known = new Set<string>([
            ...LIBRARY.map((item) => item.templateId),
            ...(parsed.customButtons ?? []).map((item) => item.templateId),
          ]);
          setFavorites(parsed.favorites.filter((id) => known.has(id)));
        }
        if (parsed.settings) setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ pages, activePageId, customButtons, favorites, settings }),
    );
  }, [pages, activePageId, customButtons, favorites, settings, hydrated]);

  const activePage =
    pages.find((page) => page.id === activePageId) ?? pages[0] ?? DEFAULT_PAGES[0]!;

  const recordActivity = useCallback((label: string, detail: string, icon = "Zap") => {
    setActivity((current) =>
      [{ id: uid("activity"), label, detail, time: "agora", icon }, ...current].slice(0, 8),
    );
  }, []);

  const addToDeck = useCallback(
    (item: DeckItem, requestedSlot?: number) => {
      const page = pages.find((entry) => entry.id === activePageId) ?? pages[0];
      if (!page) return false;
      const emptySlot =
        requestedSlot !== undefined && !page.slots[requestedSlot]
          ? requestedSlot
          : page.slots.findIndex((slot) => slot === null);
      if (emptySlot < 0 || emptySlot >= DECK_SLOTS) {
        toast.error("Esta página está cheia", {
          description: "Remova um botão ou crie uma nova página.",
        });
        return false;
      }
      const nextItem = instantiateItem(item, uid("button"));
      setPages((current) =>
        current.map((entry) =>
          entry.id === page.id
            ? {
                ...entry,
                slots: entry.slots.map((slot, index) => (index === emptySlot ? nextItem : slot)),
              }
            : entry,
        ),
      );
      recordActivity(
        `${item.name} adicionado`,
        `Página ${page.name} · Botão ${emptySlot + 1}`,
        item.icon,
      );
      toast.success(`${item.name} adicionado ao Deck`, {
        description: `${page.name} · posição ${emptySlot + 1}`,
      });
      return true;
    },
    [pages, activePageId, recordActivity],
  );

  const updateDeckItem = useCallback((id: string, updates: Partial<DeckItem>) => {
    setPages((current) =>
      current.map((page) => ({
        ...page,
        slots: page.slots.map((item) =>
          item?.id === id ? { ...item, ...sanitizeItemUpdates(item, updates) } : item,
        ),
      })),
    );
  }, []);

  const duplicateDeckItem = useCallback(
    (slot: number) => {
      const item = activePage.slots[slot];
      if (!item) return;
      addToDeck({ ...item, name: `${item.name} cópia` });
    },
    [activePage, addToDeck],
  );

  const removeDeckItem = useCallback(
    (slot: number) => {
      const item = activePage.slots[slot];
      if (!item) return;
      setPages((current) =>
        current.map((page) =>
          page.id === activePage.id
            ? { ...page, slots: page.slots.map((entry, index) => (index === slot ? null : entry)) }
            : page,
        ),
      );
      recordActivity(`${item.name} removido`, `Página ${activePage.name}`, "Trash2");
      toast.success("Botão removido da grade");
    },
    [activePage, recordActivity],
  );

  const moveDeckItem = useCallback(
    (from: number, to: number) => {
      setPages((current) =>
        current.map((page) =>
          page.id === activePageId ? { ...page, slots: moveGridItem(page.slots, from, to) } : page,
        ),
      );
    },
    [activePageId],
  );

  const addPage = useCallback(
    (name: string) => {
      const id = uid("page");
      const page: DeckPage = {
        id,
        name: name.trim() || "Nova página",
        slots: Array<DeckItem | null>(DECK_SLOTS).fill(null),
      };
      setPages((current) => [...current, page]);
      setActivePageId(id);
      recordActivity("Página criada", page.name, "Layers3");
      toast.success(`Página “${page.name}” criada`);
    },
    [recordActivity],
  );

  const renamePage = useCallback((id: string, name: string) => {
    if (!name.trim()) return;
    setPages((current) =>
      current.map((page) => (page.id === id ? { ...page, name: name.trim() } : page)),
    );
    toast.success("Página renomeada");
  }, []);

  const duplicatePage = useCallback(
    (id: string) => {
      const source = pages.find((page) => page.id === id);
      if (!source) return;
      const newId = uid("page");
      const copy: DeckPage = {
        ...source,
        id: newId,
        name: `${source.name} cópia`,
        slots: source.slots.map((item, index) =>
          item ? { ...item, id: `${newId}-${index}` } : null,
        ),
      };
      setPages((current) => [...current, copy]);
      setActivePageId(newId);
      toast.success("Página duplicada");
    },
    [pages],
  );

  const deletePage = useCallback(
    (id: string) => {
      if (pages.length <= 1) {
        toast.error("Mantenha pelo menos uma página");
        return;
      }
      const target = pages.find((page) => page.id === id);
      const remaining = pages.filter((page) => page.id !== id);
      setPages(remaining);
      if (activePageId === id && remaining[0]) setActivePageId(remaining[0].id);
      toast.success(`Página “${target?.name ?? ""}” excluída`);
    },
    [pages, activePageId],
  );

  const reorderPage = useCallback((id: string, direction: -1 | 1) => {
    setPages((current) => {
      const index = current.findIndex((page) => page.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });
  }, []);

  const addCustom = useCallback((item: DeckItem) => {
    setCustomButtons((current) => [
      ...current,
      { ...item, id: uid("custom"), templateId: uid("template"), custom: true },
    ]);
    toast.success("Botão personalizado criado");
  }, []);

  const updateCustom = useCallback((id: string, updates: Partial<DeckItem>) => {
    setCustomButtons((current) =>
      current.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
    setPages((current) =>
      current.map((page) => ({
        ...page,
        slots: page.slots.map((item) => (item?.templateId === id ? { ...item, ...updates } : item)),
      })),
    );
    toast.success("Alterações salvas");
  }, []);

  const duplicateCustom = useCallback(
    (id: string) => {
      const item = customButtons.find((entry) => entry.id === id);
      if (!item) return;
      setCustomButtons((current) => [
        ...current,
        { ...item, id: uid("custom"), templateId: uid("template"), name: `${item.name} cópia` },
      ]);
      toast.success("Botão duplicado");
    },
    [customButtons],
  );

  const deleteCustom = useCallback((id: string) => {
    setCustomButtons((current) => current.filter((item) => item.id !== id));
    toast.success("Botão personalizado excluído");
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );
  }, []);

  const updateSettings = useCallback((updates: Partial<DeckSettings>) => {
    setSettings((current) => ({ ...current, ...updates }));
  }, []);

  const value = useMemo<DeckContextValue>(
    () => ({
      pages,
      activePageId,
      activePage,
      customButtons,
      favorites,
      activity,
      settings,
      hydrated,
      setActivePageId,
      addToDeck,
      updateDeckItem,
      duplicateDeckItem,
      removeDeckItem,
      moveDeckItem,
      addPage,
      renamePage,
      duplicatePage,
      deletePage,
      reorderPage,
      addCustom,
      updateCustom,
      duplicateCustom,
      deleteCustom,
      toggleFavorite,
      updateSettings,
      recordActivity,
    }),
    [
      pages,
      activePageId,
      activePage,
      customButtons,
      favorites,
      activity,
      settings,
      hydrated,
      addToDeck,
      updateDeckItem,
      duplicateDeckItem,
      removeDeckItem,
      moveDeckItem,
      addPage,
      renamePage,
      duplicatePage,
      deletePage,
      reorderPage,
      addCustom,
      updateCustom,
      duplicateCustom,
      deleteCustom,
      toggleFavorite,
      updateSettings,
      recordActivity,
    ],
  );

  return <DeckContext.Provider value={value}>{children}</DeckContext.Provider>;
}

export function useDeck() {
  const context = useContext(DeckContext);
  if (!context) throw new Error("useDeck must be used within DeckProvider");
  return context;
}

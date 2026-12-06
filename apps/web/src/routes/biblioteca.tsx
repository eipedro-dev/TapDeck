import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Heart, LibraryBig, Search, SlidersHorizontal, X } from "lucide-react";
import { ButtonCard } from "@/components/tapdeck/button-card";
import { PageHeader } from "@/components/tapdeck/page-header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CATEGORIES, LIBRARY, type Category } from "@/lib/deck-data";
import { useDeck } from "@/state/deck-context";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/biblioteca")({
  head: () => ({
    meta: [
      { title: "Biblioteca de botões — Tapdeck" },
      {
        name: "description",
        content:
          "Explore 50 botões prontos para aplicativos, áudio, desenvolvimento, jogos, streaming e utilidades.",
      },
      { property: "og:title", content: "Biblioteca de botões — Tapdeck" },
      {
        property: "og:description",
        content: "50 ações prontas para deixar o seu Deck do seu jeito.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LibraryPage,
});

function LibraryPage() {
  const { addToDeck, favorites, toggleFavorite, activePage } = useDeck();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category | "Todas">("Todas");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      LIBRARY.filter((item) => {
        const matchesSearch = `${item.name} ${item.description} ${item.actionType}`
          .toLowerCase()
          .includes(search.toLowerCase());
        return (
          matchesSearch &&
          (category === "Todas" || item.category === category) &&
          (!favoritesOnly || favorites.includes(item.templateId))
        );
      }),
    [search, category, favoritesOnly, favorites],
  );

  const add = (item: (typeof LIBRARY)[number]) => {
    if (addToDeck(item)) {
      setLastAdded(item.templateId);
      window.setTimeout(
        () => setLastAdded((current) => (current === item.templateId ? null : current)),
        1800,
      );
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] animate-slide-up">
      <PageHeader
        title="Uma ação para cada toque"
        description="Comece com um modelo pronto e personalize depois. Arraste um card diretamente para o Meu Deck ou adicione com um clique."
        badge={
          <span className="rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[9px] text-muted-foreground">
            50 MODELOS
          </span>
        }
      />
      <div className="surface-panel mb-6 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por aplicativo, ação ou atalho..."
              className="h-11 border-input bg-background pl-10 pr-10"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Limpar busca"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button
            variant={favoritesOnly ? "default" : "outline"}
            onClick={() => setFavoritesOnly((value) => !value)}
            className={cn("h-11 border-input", !favoritesOnly && "bg-transparent")}
          >
            <Heart className={cn(favoritesOnly && "fill-current")} /> Favoritos{" "}
            <span className="rounded bg-background/20 px-1.5 font-mono text-[9px]">
              {favorites.length}
            </span>
          </Button>
        </div>
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          <SlidersHorizontal className="mr-1 h-4 w-4 shrink-0 text-muted-foreground" />
          <button
            onClick={() => setCategory("Todas")}
            className={cn(
              "shrink-0 cursor-pointer rounded-lg px-3 py-2 text-xs text-muted-foreground transition hover:bg-accent hover:text-foreground",
              category === "Todas" && "bg-accent text-foreground",
            )}
          >
            Todas <span className="ml-1 font-mono text-[9px] opacity-60">50</span>
          </button>
          {CATEGORIES.map((entry) => (
            <button
              key={entry.name}
              onClick={() => setCategory(entry.name)}
              className={cn(
                "shrink-0 cursor-pointer rounded-lg px-3 py-2 text-xs text-muted-foreground transition hover:bg-accent hover:text-foreground",
                category === entry.name && "bg-orange-soft text-primary",
              )}
            >
              {entry.short}
              <span className="ml-1.5 font-mono text-[9px] opacity-60">10</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{filtered.length}</span>{" "}
          {filtered.length === 1 ? "botão encontrado" : "botões encontrados"}
        </p>
        <p className="hidden font-mono text-[9px] text-muted-foreground/70 sm:block">
          ADICIONANDO EM: {activePage.name.toUpperCase()}
        </p>
      </div>

      {filtered.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((item) => (
            <ButtonCard
              key={item.id}
              item={item}
              favorite={favorites.includes(item.templateId)}
              onToggleFavorite={() => toggleFavorite(item.templateId)}
              onAdd={() => add(item)}
              added={lastAdded === item.templateId}
            />
          ))}
        </div>
      ) : (
        <div className="surface-panel grid place-items-center px-6 py-20 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-surface-raised">
            <LibraryBig className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="mt-4 font-medium">Nenhum botão por aqui</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Tente outro termo ou remova os filtros selecionados.
          </p>
          <Button
            variant="outline"
            className="mt-5 border-input bg-transparent"
            onClick={() => {
              setSearch("");
              setCategory("Todas");
              setFavoritesOnly(false);
            }}
          >
            Limpar filtros
          </Button>
        </div>
      )}
    </div>
  );
}

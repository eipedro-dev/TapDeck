import type { LibraryCategory, LibraryItem } from "@tapdeck/shared";
import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Heart, LibraryBig, Search, SlidersHorizontal, X } from "@/lib/icons";
import { ButtonCard } from "@/components/tapdeck/button-card";
import { PageHeader } from "@/components/tapdeck/page-header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CATEGORIES, matchesSearch } from "@/lib/deck";
import { useDeck } from "@/state/deck-context";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/biblioteca")({
  head: () => ({
    meta: [
      { title: "Biblioteca de botões — Tapdeck" },
      {
        name: "description",
        content: "Explore botões prontos para aplicativos, áudio, jogos, streaming e utilidades.",
      },
      { property: "og:title", content: "Biblioteca de botões — Tapdeck" },
      {
        property: "og:description",
        content: "Ações prontas para deixar o seu Deck do seu jeito.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LibraryPage,
});

function LibraryPage() {
  const { addToDeck, library, toggleFavorite, activePage } = useDeck();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<LibraryCategory | "all">("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  // Os personalizados têm a própria tela.
  const items = useMemo(() => library.filter((item) => !item.custom), [library]);
  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          matchesSearch(item, search) &&
          (category === "all" || item.category === category) &&
          (!favoritesOnly || item.favorite),
      ),
    [search, category, favoritesOnly, items],
  );

  const add = async (item: LibraryItem) => {
    if (!(await addToDeck(item))) return;
    setLastAdded(item.key);
    window.setTimeout(
      () => setLastAdded((current) => (current === item.key ? null : current)),
      1800,
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] animate-slide-up">
      <PageHeader
        title="Uma ação para cada toque"
        description="Comece com um modelo pronto e personalize depois. Arraste um card diretamente para o Meu Deck ou adicione com um clique."
        badge={
          <span className="rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[9px] text-muted-foreground">
            {items.length} MODELOS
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
              {items.filter((item) => item.favorite).length}
            </span>
          </Button>
        </div>
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          <SlidersHorizontal className="mr-1 h-4 w-4 shrink-0 text-muted-foreground" />
          <button
            onClick={() => setCategory("all")}
            className={cn(
              "shrink-0 cursor-pointer rounded-lg px-3 py-2 text-xs text-muted-foreground transition hover:bg-accent hover:text-foreground",
              category === "all" && "bg-accent text-foreground",
            )}
          >
            Todas <span className="ml-1 font-mono text-[9px] opacity-60">{items.length}</span>
          </button>
          {CATEGORIES.map((entry) => (
            <button
              key={entry.key}
              onClick={() => setCategory(entry.key)}
              className={cn(
                "shrink-0 cursor-pointer rounded-lg px-3 py-2 text-xs text-muted-foreground transition hover:bg-accent hover:text-foreground",
                category === entry.key && "bg-orange-soft text-primary",
              )}
            >
              {entry.short}
              <span className="ml-1.5 font-mono text-[9px] opacity-60">
                {items.filter((item) => item.category === entry.key).length}
              </span>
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
              key={item.key}
              item={item}
              onToggleFavorite={() => void toggleFavorite(item.key)}
              onAdd={() => void add(item)}
              added={lastAdded === item.key}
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
              setCategory("all");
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

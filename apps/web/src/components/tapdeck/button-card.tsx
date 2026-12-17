import type { LibraryItem } from "@tapdeck/shared";
import type { DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { buttonBackground } from "@/lib/appearance";
import { categoryName, itemActionLabel, LIBRARY_DRAG_TYPE } from "@/lib/deck";
import { Check, Heart, Plus } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { DeckIcon } from "./deck-icon";

interface ButtonCardProps {
  item: LibraryItem;
  onToggleFavorite: () => void;
  onAdd: () => void;
  added?: boolean;
}

export function ButtonCard({ item, onToggleFavorite, onAdd, added }: ButtonCardProps) {
  const onDragStart = (event: DragEvent<HTMLElement>) => {
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData(LIBRARY_DRAG_TYPE, item.key);
  };

  return (
    <article
      draggable
      onDragStart={onDragStart}
      className="group surface-panel relative flex min-h-[248px] flex-col p-4 transition duration-200 hover:-translate-y-0.5 hover:border-muted-foreground/35"
    >
      <div className="flex items-start justify-between">
        <div
          className="grid h-[74px] w-[74px] place-items-center overflow-hidden rounded-xl border border-border/60 text-foreground"
          style={{ background: buttonBackground(item) }}
        >
          <DeckIcon icon={item.icon} className="h-8 w-8" />
        </div>
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-label={
            item.favorite ? `Remover ${item.name} dos favoritos` : `Favoritar ${item.name}`
          }
          className={cn(
            "rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-primary",
            item.favorite && "text-primary",
          )}
        >
          <Heart className={cn("h-4 w-4", item.favorite && "fill-current")} />
        </button>
      </div>
      <div className="mt-4 flex-1">
        <p className="tech-label text-[7px] text-muted-foreground/70">
          {categoryName(item.category)}
        </p>
        <h3 className="mt-1.5 text-sm font-medium text-foreground">{item.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {item.description}
        </p>
      </div>
      <div className="mt-4">
        <p className="mb-3 truncate font-mono text-[9px] text-muted-foreground/80">
          {itemActionLabel(item)}
        </p>
        <Button
          onClick={onAdd}
          variant={added ? "secondary" : "outline"}
          size="sm"
          className="w-full cursor-pointer border-input bg-transparent text-xs hover:border-primary/50 hover:bg-orange-soft hover:text-foreground"
        >
          {added ? (
            <Check className="h-3.5 w-3.5 text-success" />
          ) : (
            <Plus className="h-3.5 w-3.5 text-primary" />
          )}
          {added ? "Adicionado" : "Adicionar ao meu Deck"}
        </Button>
      </div>
    </article>
  );
}

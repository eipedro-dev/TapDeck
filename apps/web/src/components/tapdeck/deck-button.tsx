import type { CSSProperties, DragEvent } from "react";
import { Plus } from "@/lib/icons";
import { LABEL_COLORS, resolveLabelColor, type DeckItem } from "@/lib/deck-data";
import { cn } from "@/lib/utils";
import { DeckIcon } from "./deck-icon";

interface DeckButtonProps {
  item: DeckItem;
  selected?: boolean;
  compact?: boolean;
  className?: string;
  draggable?: boolean;
  onClick?: () => void;
  onDragStart?: (event: DragEvent<HTMLButtonElement>) => void;
  onDragOver?: (event: DragEvent<HTMLButtonElement>) => void;
  onDrop?: (event: DragEvent<HTMLButtonElement>) => void;
  onDragEnd?: () => void;
}

export function DeckButton({
  item,
  selected,
  compact,
  className,
  onClick,
  ...dragProps
}: DeckButtonProps) {
  const style: CSSProperties = {
    background: item.gradient ? "var(--gradient-system)" : item.color,
  };
  const labelColor = resolveLabelColor(item);
  return (
    <button
      type="button"
      aria-label={`${item.name}: ${item.description}`}
      aria-pressed={selected}
      onClick={onClick}
      style={style}
      className={cn(
        "group/deck-button relative flex min-w-0 cursor-pointer flex-col items-start justify-between overflow-hidden rounded-xl border border-border/70 p-3 text-left text-foreground transition duration-200 hover:-translate-y-0.5 hover:border-muted-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        selected &&
          "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background orange-glow",
        compact && "rounded-lg p-2",
        className,
      )}
      {...dragProps}
    >
      <span className="absolute inset-0 bg-background/5 opacity-0 transition group-hover/deck-button:opacity-100" />
      <DeckIcon
        item={item}
        className={cn("relative h-7 w-7 text-foreground", compact && "h-5 w-5")}
      />
      <span
        data-label-color={labelColor}
        style={{ color: LABEL_COLORS[labelColor] }}
        className={cn(
          "relative line-clamp-2 w-full text-xs font-medium leading-tight",
          compact && "text-[9px]",
        )}
      >
        {item.name}
      </span>
      {item.custom && (
        <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
      )}
    </button>
  );
}

interface EmptySlotProps {
  index: number;
  onClick?: () => void;
  onDragOver?: (event: DragEvent<HTMLButtonElement>) => void;
  onDrop?: (event: DragEvent<HTMLButtonElement>) => void;
}

export function EmptySlot({ index, onClick, ...dragProps }: EmptySlotProps) {
  return (
    <button
      type="button"
      aria-label={`Adicionar botão na posição ${index + 1}`}
      onClick={onClick}
      className="group flex min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-input bg-background/35 p-2 text-muted-foreground transition hover:border-primary/60 hover:bg-orange-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      {...dragProps}
    >
      <Plus className="h-5 w-5 transition-transform group-hover:rotate-90" />
      <span className="tech-label text-[8px] opacity-70">{String(index + 1).padStart(2, "0")}</span>
    </button>
  );
}

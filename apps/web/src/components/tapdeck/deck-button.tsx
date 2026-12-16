import type { Button } from "@tapdeck/shared";
import type { DragEvent } from "react";
import {
  buttonBackground,
  isCustomButton,
  LABEL_COLORS,
  resolveLabelColor,
} from "@/lib/appearance";
import { actionDetail, actionTypeLabel } from "@/lib/deck";
import { Plus } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { DeckIcon } from "./deck-icon";

type DeckButtonItem = Omit<Button, "id" | "pageId" | "row" | "col">;

interface DeckButtonProps {
  item: DeckButtonItem;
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
  const labelColor = resolveLabelColor(item);
  const action = `${actionTypeLabel(item.action.type)}, ${actionDetail(item.action)}`;
  return (
    <button
      type="button"
      aria-label={`${item.label}: ${action}`}
      aria-pressed={selected}
      onClick={onClick}
      style={{ background: buttonBackground(item) }}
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
        icon={item.icon}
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
        {item.label}
      </span>
      {isCustomButton(item) && (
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
      className="group flex h-full w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-input bg-background/35 p-2 text-muted-foreground transition hover:border-primary/60 hover:bg-orange-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      {...dragProps}
    >
      <Plus className="h-5 w-5 transition-transform group-hover:rotate-90" />
      <span className="tech-label text-[8px] opacity-70">{String(index + 1).padStart(2, "0")}</span>
    </button>
  );
}

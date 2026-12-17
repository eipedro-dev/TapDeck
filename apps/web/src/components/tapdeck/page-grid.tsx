import type { Page } from "@tapdeck/shared";
import { gridTemplate, pageSlots } from "@/lib/deck";
import { cn } from "@/lib/utils";
import { DeckButton } from "./deck-button";

/** Miniatura de uma página do Deck. */
export function PageGrid({ page, className }: { page: Page; className?: string }) {
  return (
    <div className={cn("grid", className)} style={gridTemplate(page)}>
      {pageSlots(page).map((button, slot) =>
        button ? (
          <DeckButton key={button.id} item={button} compact className="h-full w-full" />
        ) : (
          <div key={slot} className="rounded-lg border border-dashed border-input bg-surface/30" />
        ),
      )}
    </div>
  );
}

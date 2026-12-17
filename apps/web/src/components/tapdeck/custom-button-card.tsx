import type { LibraryItem } from "@tapdeck/shared";
import { Button } from "@/components/ui/button";
import { buttonBackground } from "@/lib/appearance";
import { actionDetail, itemActionLabel } from "@/lib/deck";
import { Copy, Grid3X3, Pencil, Sparkles, Trash2 } from "@/lib/icons";
import { ConfirmDialog } from "./confirm-dialog";
import { DeckIcon } from "./deck-icon";

interface CustomButtonCardProps {
  item: LibraryItem;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onAdd: () => void;
}

export function CustomButtonCard({
  item,
  onEdit,
  onDuplicate,
  onDelete,
  onAdd,
}: CustomButtonCardProps) {
  return (
    <article className="surface-panel group overflow-hidden transition hover:border-primary/30">
      <div className="relative flex h-36 items-center justify-center border-b border-border bg-background/60">
        <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-primary/20 bg-orange-soft px-2 py-1 text-[9px] text-primary">
          <Sparkles className="h-3 w-3" /> Personalizado
        </div>
        <div
          className="grid h-20 w-20 place-items-center rounded-2xl border border-border/60 shadow-xl transition duration-300 group-hover:scale-105"
          style={{ background: buttonBackground(item) }}
        >
          <DeckIcon icon={item.icon} className="h-8 w-8" />
        </div>
      </div>
      <div className="p-4">
        <h3 className="text-sm font-medium">{item.name}</h3>
        <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-relaxed text-muted-foreground">
          {item.description}
        </p>
        <p className="mt-3 truncate font-mono text-[9px] text-muted-foreground/70">
          {itemActionLabel(item)} · {item.action && actionDetail(item.action)}
        </p>
      </div>
      <div className="flex items-center gap-1 border-t border-border p-2">
        <Button variant="ghost" size="sm" onClick={onEdit} className="flex-1 text-xs">
          <Pencil className="h-3.5 w-3.5" /> Editar
        </Button>
        <Button variant="ghost" size="icon" onClick={onDuplicate} title="Duplicar">
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <ConfirmDialog
          trigger={
            <Button
              variant="ghost"
              size="icon"
              title="Excluir"
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          }
          title={`Excluir “${item.name}”?`}
          description="Esta ação não pode ser desfeita. Instâncias já adicionadas ao Deck serão mantidas."
          confirmLabel="Excluir botão"
          onConfirm={onDelete}
        />
        <Button size="sm" onClick={onAdd} className="ml-1 text-xs">
          <Grid3X3 className="h-3.5 w-3.5" /> Ao Deck
        </Button>
      </div>
    </article>
  );
}

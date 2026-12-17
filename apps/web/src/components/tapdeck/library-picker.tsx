import type { LibraryItem } from "@tapdeck/shared";
import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { buttonBackground } from "@/lib/appearance";
import { itemActionLabel, matchesSearch } from "@/lib/deck";
import { Plus, Search } from "@/lib/icons";
import { useDeck } from "@/state/deck-context";
import { DeckIcon } from "./deck-icon";

export function LibraryPicker({
  open,
  onOpenChange,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (item: LibraryItem) => void;
}) {
  const [search, setSearch] = useState("");
  const { library } = useDeck();
  const items = useMemo(
    () =>
      library
        .filter((item) => matchesSearch(item, search))
        // Os personalizados primeiro: são os que a pessoa criou para usar.
        .sort((a, b) => Number(b.custom) - Number(a.custom)),
    [search, library],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[82vh] max-w-3xl flex-col overflow-hidden border-border bg-popover p-0">
        <DialogHeader className="border-b border-border px-6 pb-5 pt-6">
          <DialogTitle>Adicionar um botão</DialogTitle>
          <DialogDescription>
            Escolha uma ação pronta ou um dos seus botões personalizados.
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 pt-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome, aplicativo ou ação..."
              className="h-11 border-input bg-background pl-10"
            />
          </div>
        </div>
        <div className="grid flex-1 gap-2 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onSelect(item);
                onOpenChange(false);
              }}
              className="group flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface p-3 text-left transition hover:border-primary/50 hover:bg-surface-hover"
            >
              <span
                className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-border/60"
                style={{ background: buttonBackground(item) }}
              >
                <DeckIcon icon={item.icon} className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium">{item.name}</span>
                <span className="mt-1 block truncate text-[10px] text-muted-foreground">
                  {itemActionLabel(item)}
                </span>
              </span>
              <Plus className="h-4 w-4 text-muted-foreground transition group-hover:text-primary" />
            </button>
          ))}
          {items.length === 0 && (
            <p className="col-span-full py-12 text-center text-sm text-muted-foreground">
              Nenhum botão encontrado para “{search}”.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

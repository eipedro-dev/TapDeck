import type { Page } from "@tapdeck/shared";
import { useState, type DragEvent } from "react";
import { gridTemplate, LIBRARY_DRAG_TYPE, pageSlots } from "@/lib/deck";
import { Move, Trash2 } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { DeckButton, EmptySlot } from "./deck-button";

interface DevicePreviewProps {
  page: Page;
  deviceName: string;
  selectedSlot: number | null;
  onSelect: (index: number) => void;
  onAdd: (index: number) => void;
  onMove: (from: number, to: number) => void;
  onAddTemplate: (libraryKey: string, slot: number) => void;
  onRemove: (index: number) => void;
}

export function DevicePreview({
  page,
  deviceName,
  selectedSlot,
  onSelect,
  onAdd,
  onMove,
  onAddTemplate,
  onRemove,
}: DevicePreviewProps) {
  const [dragging, setDragging] = useState<number | null>(null);
  const [overSlot, setOverSlot] = useState<number | null>(null);

  const allowDrop = (event: DragEvent, index: number) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setOverSlot(index);
  };

  const drop = (event: DragEvent, index: number) => {
    event.preventDefault();
    const libraryKey = event.dataTransfer.getData(LIBRARY_DRAG_TYPE);
    if (libraryKey) onAddTemplate(libraryKey, index);
    else if (dragging !== null && dragging !== index) onMove(dragging, index);
    setDragging(null);
    setOverSlot(null);
  };

  return (
    <section
      className="surface-panel relative overflow-hidden p-4 sm:p-6"
      aria-label="Visualização do Deck"
    >
      <div className="pointer-events-none absolute inset-0 subtle-grid opacity-[0.12]" />
      <div className="relative mb-5 flex items-center justify-between">
        <div>
          <p className="tech-label text-muted-foreground">DISPOSITIVO ATIVO</p>
          <h3 className="mt-1.5 text-sm font-medium">
            {deviceName}{" "}
            <span className="ml-2 font-normal text-muted-foreground">/ {page.name}</span>
          </h3>
        </div>
        <span className="rounded-full border border-border bg-surface-raised px-3 py-1 font-mono text-[9px] text-muted-foreground">
          HORIZONTAL · {page.cols} × {page.rows}
        </span>
      </div>

      <div className="relative mx-auto w-full max-w-[820px] py-3">
        <div className="device-shadow rounded-[28px] border border-input bg-surface-raised p-2.5 sm:p-3.5">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[19px] border border-border bg-background p-3 sm:p-4">
            <span className="absolute left-1.5 top-1/2 h-10 w-1 -translate-y-1/2 rounded-full bg-surface-hover" />
            <div className="grid h-full gap-2 sm:gap-2.5" style={gridTemplate(page)}>
              {pageSlots(page).map((item, index) => (
                <div
                  key={item?.id ?? `empty-${index}`}
                  className={cn(
                    "min-h-0 min-w-0 rounded-xl transition",
                    overSlot === index && "ring-2 ring-primary/60",
                  )}
                >
                  {item ? (
                    <DeckButton
                      item={item}
                      selected={selectedSlot === index}
                      className="h-full w-full"
                      draggable
                      onClick={() => onSelect(index)}
                      onDragStart={(event) => {
                        setDragging(index);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", String(index));
                      }}
                      onDragOver={(event) => allowDrop(event, index)}
                      onDrop={(event) => drop(event, index)}
                      onDragEnd={() => {
                        setDragging(null);
                        setOverSlot(null);
                      }}
                    />
                  ) : (
                    <EmptySlot
                      index={index}
                      onClick={() => onAdd(index)}
                      onDragOver={(event) => allowDrop(event, index)}
                      onDrop={(event) => drop(event, index)}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between px-3 pb-0.5 pt-2.5 text-muted-foreground/60">
            <span className="h-1.5 w-1.5 rounded-full bg-input" />
            <span className="h-1 w-14 rounded-full bg-input" />
            <span className="font-mono text-[7px]">TAPDECK</span>
          </div>
        </div>
      </div>

      <div className="relative mt-4 flex min-h-8 items-center justify-center">
        {dragging !== null ? (
          <button
            type="button"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              onRemove(dragging);
              setDragging(null);
            }}
            className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-xs text-destructive animate-slide-up"
          >
            <Trash2 className="h-4 w-4" /> Solte aqui para remover
          </button>
        ) : (
          <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <Move className="h-3.5 w-3.5" /> Arraste para reorganizar · Clique em um botão para
            editar
          </p>
        )}
      </div>
    </section>
  );
}

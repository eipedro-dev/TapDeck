import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Layers3, Plus } from "lucide-react";
import { useDeck } from "@/state/deck-context";
import { LIBRARY, type DeckItem } from "@/lib/deck-data";
import { PageHeader } from "@/components/tapdeck/page-header";
import { DevicePreview } from "@/components/tapdeck/device-preview";
import { ButtonEditor } from "@/components/tapdeck/button-editor";
import { LibraryPicker } from "@/components/tapdeck/library-picker";
import { PageNameDialog } from "@/components/tapdeck/page-name-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/deck")({
  head: () => ({
    meta: [
      { title: "Meu Deck — Tapdeck" },
      {
        name: "description",
        content: "Monte e edite sua grade de atalhos do Galaxy A10 em um construtor visual 4 × 3.",
      },
      { property: "og:title", content: "Meu Deck — Tapdeck" },
      {
        property: "og:description",
        content: "Arraste, organize e personalize os botões do seu Deck.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DeckBuilder,
});

function DeckBuilder() {
  const {
    pages,
    activePage,
    activePageId,
    setActivePageId,
    customButtons,
    addToDeck,
    updateDeckItem,
    duplicateDeckItem,
    removeDeckItem,
    moveDeckItem,
    addPage,
  } = useDeck();
  const [selectedSlot, setSelectedSlot] = useState<number | null>(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pageDialogOpen, setPageDialogOpen] = useState(false);
  const [targetSlot, setTargetSlot] = useState<number | undefined>();

  useEffect(() => {
    setSelectedSlot(0);
  }, [activePageId]);

  const selectedItem = selectedSlot !== null ? (activePage.slots[selectedSlot] ?? null) : null;
  const openPicker = (slot?: number) => {
    setTargetSlot(slot);
    setPickerOpen(true);
  };
  const selectTemplate = (item: DeckItem) => {
    if (addToDeck(item, targetSlot)) setSelectedSlot(targetSlot ?? null);
    setTargetSlot(undefined);
  };
  const addDroppedTemplate = (templateId: string, slot: number) => {
    const item =
      LIBRARY.find((entry) => entry.templateId === templateId) ??
      customButtons.find((entry) => entry.templateId === templateId || entry.id === templateId);
    if (item && addToDeck(item, slot)) setSelectedSlot(slot);
  };

  return (
    <div className="mx-auto max-w-[1600px] animate-slide-up">
      <PageHeader
        title="Construa seu Deck"
        description="Organize seus atalhos como quiser. Tudo o que você altera aqui aparece no Galaxy A10."
        badge={
          <span className="hidden items-center gap-1.5 rounded-full border border-success/20 bg-success/5 px-2.5 py-1 text-[10px] text-success sm:flex">
            <Check className="h-3 w-3" /> Sincronizado
          </span>
        }
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => setPageDialogOpen(true)}
              className="border-input bg-transparent"
            >
              <Layers3 /> Nova página
            </Button>
            <Button onClick={() => openPicker()}>
              <Plus /> Adicionar botão
            </Button>
          </>
        }
      />

      <div
        className="mb-5 flex gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Páginas do Deck"
      >
        {pages.map((page, index) => (
          <button
            key={page.id}
            role="tab"
            aria-selected={page.id === activePageId}
            onClick={() => setActivePageId(page.id)}
            className={cn(
              "flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-xs text-muted-foreground transition hover:border-muted-foreground/40 hover:text-foreground",
              page.id === activePageId && "border-primary/60 bg-orange-soft text-foreground",
            )}
          >
            <span
              className={cn(
                "font-mono text-[8px] text-muted-foreground/60",
                page.id === activePageId && "text-primary",
              )}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            {page.name}
            <span className="rounded-md bg-background/60 px-1.5 py-0.5 font-mono text-[8px] text-muted-foreground">
              {page.slots.filter(Boolean).length}/12
            </span>
          </button>
        ))}
        <button
          onClick={() => setPageDialogOpen(true)}
          className="grid w-10 shrink-0 cursor-pointer place-items-center rounded-lg border border-dashed border-input text-muted-foreground transition hover:border-primary hover:text-primary"
          aria-label="Adicionar página"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <DevicePreview
          page={activePage}
          selectedSlot={selectedSlot}
          onSelect={setSelectedSlot}
          onAdd={openPicker}
          onMove={moveDeckItem}
          onAddTemplate={addDroppedTemplate}
          onRemove={(slot) => {
            removeDeckItem(slot);
            setSelectedSlot(null);
          }}
        />
        <ButtonEditor
          item={selectedItem}
          onChange={(updates) => selectedItem && updateDeckItem(selectedItem.id, updates)}
          onDuplicate={() => selectedSlot !== null && duplicateDeckItem(selectedSlot)}
          onRemove={() => {
            if (selectedSlot !== null) removeDeckItem(selectedSlot);
            setSelectedSlot(null);
          }}
        />
      </div>

      <LibraryPicker open={pickerOpen} onOpenChange={setPickerOpen} onSelect={selectTemplate} />
      <PageNameDialog
        open={pageDialogOpen}
        onOpenChange={setPageDialogOpen}
        title="Criar nova página"
        description="Comece com 12 espaços vazios e monte um Deck para cada momento."
        onSubmit={addPage}
      />
    </div>
  );
}

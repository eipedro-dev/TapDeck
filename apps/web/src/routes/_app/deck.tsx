import type { LibraryItem } from "@tapdeck/shared";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMainConnections } from "@/hooks/use-main-connections";
import { strings } from "@/i18n/pt-br-screens";
import { pageSlots } from "@/lib/deck";
import { Layers3, Plus } from "@/lib/icons";
import { useDeck } from "@/state/deck-context";
import { PageHeader } from "@/components/tapdeck/page-header";
import { DevicePreview } from "@/components/tapdeck/device-preview";
import { ButtonEditor } from "@/components/tapdeck/button-editor";
import { LibraryPicker } from "@/components/tapdeck/library-picker";
import { PageNameDialog } from "@/components/tapdeck/page-name-dialog";
import { SaveBadge } from "@/components/tapdeck/save-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/deck")({
  head: () => ({
    meta: [
      { title: "Meu Deck — Tapdeck" },
      {
        name: "description",
        content: "Monte e edite a grade de atalhos do seu celular em um construtor visual.",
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
    setActivePageId,
    library,
    addToDeck,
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
  }, [activePage.id]);

  const { device } = useMainConnections();
  const slots = pageSlots(activePage);
  const selectedItem = selectedSlot !== null ? (slots[selectedSlot] ?? null) : null;
  const openPicker = (slot?: number) => {
    setTargetSlot(slot);
    setPickerOpen(true);
  };
  const add = async (item: LibraryItem | undefined, slot: number | undefined) => {
    if (item && (await addToDeck(item, slot))) setSelectedSlot(slot ?? null);
  };
  const remove = (slot: number) => {
    const button = slots[slot];
    if (button) void removeDeckItem(button.id);
    setSelectedSlot(null);
  };
  const move = (from: number, to: number) => {
    const button = slots[from];
    if (!button) return;
    void moveDeckItem(button.id, to);
    setSelectedSlot(to);
  };

  return (
    <div className="mx-auto max-w-[1600px] animate-slide-up">
      <PageHeader
        title="Construa seu Deck"
        description="Organize seus atalhos como quiser. Tudo o que você altera aqui aparece no celular."
        badge={<SaveBadge />}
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
            aria-selected={page.id === activePage.id}
            onClick={() => setActivePageId(page.id)}
            className={cn(
              "flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-xs text-muted-foreground transition hover:border-muted-foreground/40 hover:text-foreground",
              page.id === activePage.id && "border-primary/60 bg-orange-soft text-foreground",
            )}
          >
            <span
              className={cn(
                "font-mono text-[8px] text-muted-foreground/60",
                page.id === activePage.id && "text-primary",
              )}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            {page.name}
            <span className="rounded-md bg-background/60 px-1.5 py-0.5 font-mono text-[8px] text-muted-foreground">
              {page.buttons.length}/{page.rows * page.cols}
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
          deviceName={device?.name ?? strings.devices.phone}
          selectedSlot={selectedSlot}
          onSelect={setSelectedSlot}
          onAdd={openPicker}
          onMove={move}
          onAddTemplate={(key, slot) =>
            void add(
              library.find((item) => item.key === key),
              slot,
            )
          }
          onRemove={remove}
        />
        <ButtonEditor
          item={selectedItem}
          onDuplicate={() => selectedItem && void duplicateDeckItem(selectedItem)}
          onRemove={() => selectedSlot !== null && remove(selectedSlot)}
        />
      </div>

      <LibraryPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(item) => void add(item, targetSlot)}
      />
      <PageNameDialog
        open={pageDialogOpen}
        onOpenChange={setPageDialogOpen}
        title="Criar nova página"
        description="Comece com 12 espaços vazios e monte um Deck para cada momento."
        onSubmit={(name) => void addPage(name)}
      />
    </div>
  );
}

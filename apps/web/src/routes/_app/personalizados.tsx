import type { LibraryItem } from "@tapdeck/shared";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Sparkles } from "@/lib/icons";
import { useDeck } from "@/state/deck-context";
import { CustomButtonCard } from "@/components/tapdeck/custom-button-card";
import { CustomButtonDialog } from "@/components/tapdeck/custom-button-dialog";
import { PageHeader } from "@/components/tapdeck/page-header";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/personalizados")({
  head: () => ({
    meta: [
      { title: "Meus botões personalizados — Tapdeck" },
      {
        name: "description",
        content: "Crie, edite e organize botões com seus próprios ícones, cores e ações.",
      },
      { property: "og:title", content: "Meus botões personalizados — Tapdeck" },
      {
        property: "og:description",
        content: "Crie atalhos que combinam com o seu jeito de trabalhar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CustomButtonsPage,
});

function CustomButtonsPage() {
  const { customButtons, addCustom, updateCustom, duplicateCustom, deleteCustom, addToDeck } =
    useDeck();
  /** O botão em edição; `null` para criar um novo e `undefined` com a janela fechada. */
  const [editing, setEditing] = useState<LibraryItem | null | undefined>();
  const edit = (item: LibraryItem | null = null) => setEditing(item);

  return (
    <div className="mx-auto max-w-[1500px] animate-slide-up">
      <PageHeader
        title="Feitos por você, para você"
        description="Crie ações que não existem na biblioteca e reutilize em qualquer página do seu Deck."
        badge={
          <span className="rounded-full border border-primary/20 bg-orange-soft px-2.5 py-1 font-mono text-[9px] text-primary">
            {customButtons.length} CRIADOS
          </span>
        }
        actions={
          <Button onClick={() => edit()}>
            <Plus /> Criar botão personalizado
          </Button>
        }
      />

      {customButtons.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {customButtons.map((item) => (
            <CustomButtonCard
              key={item.key}
              item={item}
              onEdit={() => edit(item)}
              onDuplicate={() => void duplicateCustom(item)}
              onDelete={() => void deleteCustom(item.key)}
              onAdd={() => void addToDeck(item)}
            />
          ))}
          <button
            onClick={() => edit()}
            className="flex min-h-[300px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-input bg-surface/30 p-6 text-muted-foreground transition hover:border-primary/50 hover:bg-orange-soft hover:text-primary"
          >
            <Plus className="h-7 w-7" />
            <span className="mt-3 text-sm font-medium">Criar outro botão</span>
            <span className="mt-1 text-xs text-muted-foreground">Comece do zero</span>
          </button>
        </div>
      ) : (
        <div className="surface-panel py-20 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-primary" />
          <h3 className="mt-4 font-medium">Crie seu primeiro botão</h3>
          <p className="mt-2 text-sm text-muted-foreground">Uma ação sua, do seu jeito.</p>
          <Button onClick={() => edit()} className="mt-5">
            <Plus /> Criar botão
          </Button>
        </div>
      )}

      {editing !== undefined && (
        <CustomButtonDialog
          item={editing}
          onClose={() => setEditing(undefined)}
          onSave={(input) => (editing ? updateCustom(editing.key, input) : addCustom(input))}
        />
      )}
    </div>
  );
}

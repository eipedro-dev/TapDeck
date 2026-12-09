import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Copy, Grid3X3, Pencil, Plus, Sparkles, Trash2 } from "@/lib/icons";
import { useDeck } from "@/state/deck-context";
import type { DeckItem } from "@/lib/deck-data";
import { PageHeader } from "@/components/tapdeck/page-header";
import { DeckIcon } from "@/components/tapdeck/deck-icon";
import { LABEL_COLORS, resolveLabelColor } from "@/lib/deck-data";
import { ButtonFields } from "@/components/tapdeck/button-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/personalizados")({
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

function blankButton(): DeckItem {
  return {
    id: "",
    templateId: "",
    name: "Novo botão",
    description: "Minha ação personalizada",
    icon: "AppWindow",
    color: "#E85002",
    actionType: "Atalho de teclado",
    actionConfig: "Ctrl + Alt + P",
    category: "Navegação e utilidades",
    gradient: false,
    custom: true,
  };
}

function CustomButtonsPage() {
  const { customButtons, addCustom, updateCustom, duplicateCustom, deleteCustom, addToDeck } =
    useDeck();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DeckItem>(blankButton);
  const editing = Boolean(draft.id);

  const edit = (item?: DeckItem) => {
    setDraft(item ? { ...item } : blankButton());
    setOpen(true);
  };
  const save = () => {
    if (!draft.name.trim()) return;
    if (editing) updateCustom(draft.id, draft);
    else addCustom(draft);
    setOpen(false);
  };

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
            <article
              key={item.id}
              className="surface-panel group overflow-hidden transition hover:border-primary/30"
            >
              <div className="relative flex h-36 items-center justify-center border-b border-border bg-background/60">
                <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-primary/20 bg-orange-soft px-2 py-1 text-[9px] text-primary">
                  <Sparkles className="h-3 w-3" /> Personalizado
                </div>
                <div
                  className="grid h-20 w-20 place-items-center rounded-2xl border border-border/60 shadow-xl transition duration-300 group-hover:scale-105"
                  style={{ background: item.gradient ? "var(--gradient-system)" : item.color }}
                >
                  <DeckIcon item={item} className="h-8 w-8" />
                </div>
              </div>
              <div className="p-4">
                <h3 className="text-sm font-medium">{item.name}</h3>
                <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
                <p className="mt-3 truncate font-mono text-[9px] text-muted-foreground/70">
                  {item.actionType} · {item.actionConfig}
                </p>
              </div>
              <div className="flex items-center gap-1 border-t border-border p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => edit(item)}
                  className="flex-1 text-xs"
                >
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => duplicateCustom(item.id)}
                  title="Duplicar"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Excluir"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="border-border bg-popover">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir “{item.name}”?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Esta ação não pode ser desfeita. Instâncias já adicionadas ao Deck serão
                        mantidas.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="border-input bg-transparent">
                        Cancelar
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => deleteCustom(item.id)}
                        className="bg-destructive text-destructive-foreground"
                      >
                        Excluir botão
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <Button size="sm" onClick={() => addToDeck(item)} className="ml-1 text-xs">
                  <Grid3X3 className="h-3.5 w-3.5" /> Ao Deck
                </Button>
              </div>
            </article>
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[88vh] max-w-2xl flex-col overflow-hidden border-border bg-popover p-0">
          <DialogHeader className="border-b border-border p-6">
            <DialogTitle>
              {editing ? "Editar botão personalizado" : "Criar botão personalizado"}
            </DialogTitle>
            <DialogDescription>
              Defina a aparência e o comportamento do seu novo atalho.
            </DialogDescription>
          </DialogHeader>
          <div className="grid flex-1 gap-6 overflow-y-auto p-6 sm:grid-cols-[150px_1fr]">
            <div>
              <p className="tech-label mb-3 text-muted-foreground">PRÉVIA</p>
              <div
                className="sticky top-0 grid aspect-square w-full place-items-center rounded-2xl border border-border"
                style={{ background: draft.gradient ? "var(--gradient-system)" : draft.color }}
              >
                <div className="flex flex-col items-center gap-3">
                  <DeckIcon item={draft} className="h-9 w-9" />
                  <span
                    data-label-color={resolveLabelColor(draft)}
                    style={{ color: LABEL_COLORS[resolveLabelColor(draft)] }}
                    className="max-w-[120px] break-words text-center text-xs font-medium"
                  >
                    {draft.name}
                  </span>
                </div>
              </div>
            </div>
            <div>
              <div className="mb-5 space-y-2">
                <Label htmlFor="custom-description" className="text-xs text-muted-foreground">
                  Descrição
                </Label>
                <Input
                  id="custom-description"
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                  className="border-input bg-background"
                  maxLength={80}
                />
              </div>
              <ButtonFields
                item={draft}
                onChange={(updates) => setDraft((current) => ({ ...current, ...updates }))}
                idPrefix="custom"
              />
            </div>
          </div>
          <DialogFooter className="border-t border-border p-4">
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              className="border-input bg-transparent"
            >
              Cancelar
            </Button>
            <Button onClick={save} disabled={!draft.name.trim()}>
              {editing ? "Salvar alterações" : "Criar botão"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

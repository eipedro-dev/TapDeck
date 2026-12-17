import type { Page } from "@tapdeck/shared";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Copy, Layers3, Pencil, Plus, Trash2 } from "@/lib/icons";
import { useDeck } from "@/state/deck-context";
import { ConfirmDialog } from "@/components/tapdeck/confirm-dialog";
import { PageGrid } from "@/components/tapdeck/page-grid";
import { PageHeader } from "@/components/tapdeck/page-header";
import { PageNameDialog } from "@/components/tapdeck/page-name-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/paginas")({
  head: () => ({
    meta: [
      { title: "Gerenciamento de páginas — Tapdeck" },
      {
        name: "description",
        content: "Crie, renomeie, duplique e reordene as páginas do seu Tapdeck.",
      },
      { property: "og:title", content: "Gerenciamento de páginas — Tapdeck" },
      {
        property: "og:description",
        content: "Um Deck diferente para cada momento, tudo organizado em um só lugar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PagesPage,
});

function PagesPage() {
  const {
    pages,
    activePage,
    setActivePageId,
    addPage,
    renamePage,
    duplicatePage,
    deletePage,
    reorderPage,
  } = useDeck();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<Page | null>(null);

  return (
    <div className="mx-auto max-w-[1500px] animate-slide-up">
      <PageHeader
        title="Um Deck para cada momento"
        description="Separe atalhos por contexto e alterne entre páginas sem perder nenhuma configuração."
        badge={
          <span className="rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[9px] text-muted-foreground">
            {pages.length} PÁGINAS
          </span>
        }
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus /> Nova página
          </Button>
        }
      />
      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {pages.map((page, index) => {
          const count = page.buttons.length;
          return (
            <article
              key={page.id}
              className={cn(
                "surface-panel overflow-hidden transition hover:border-muted-foreground/35",
                page.id === activePage.id && "border-primary/45",
              )}
            >
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "grid h-8 w-8 place-items-center rounded-lg bg-surface-raised font-mono text-[10px] text-muted-foreground",
                      page.id === activePage.id && "bg-orange-soft text-primary",
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="text-sm font-medium">{page.name}</h3>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {count} de {page.rows * page.cols} botões
                    </p>
                  </div>
                </div>
                {page.id === activePage.id && (
                  <span className="rounded-full bg-orange-soft px-2 py-1 text-[9px] text-primary">
                    Em uso
                  </span>
                )}
              </div>
              <div className="bg-background/50 p-5">
                <PageGrid page={page} className="aspect-[16/8] gap-1.5" />
              </div>
              <div className="flex items-center justify-between border-t border-border px-3 py-2">
                <div className="flex">
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={index === 0}
                    onClick={() => void reorderPage(page.id, -1)}
                    title="Mover para a esquerda"
                  >
                    <ArrowLeft />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={index === pages.length - 1}
                    onClick={() => void reorderPage(page.id, 1)}
                    title="Mover para a direita"
                  >
                    <ArrowRight />
                  </Button>
                </div>
                <div className="flex">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setEditingPage(page)}
                    title="Renomear"
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => void duplicatePage(page)}
                    title="Duplicar"
                  >
                    <Copy />
                  </Button>
                  <ConfirmDialog
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Excluir"
                        className="hover:text-destructive"
                      >
                        <Trash2 />
                      </Button>
                    }
                    title={`Excluir a página “${page.name}”?`}
                    description={`Todos os ${count} botões posicionados nesta página serão removidos. Os modelos da biblioteca não serão afetados.`}
                    confirmLabel="Excluir página"
                    onConfirm={() => void deletePage(page)}
                  />
                </div>
              </div>
              <Link
                to="/deck"
                onClick={() => setActivePageId(page.id)}
                className="flex items-center justify-center gap-2 border-t border-border py-3 text-xs font-medium text-muted-foreground transition hover:bg-orange-soft hover:text-primary"
              >
                Abrir no construtor <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          );
        })}
        <button
          onClick={() => setCreateOpen(true)}
          className="flex min-h-[350px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-input bg-surface/20 text-muted-foreground transition hover:border-primary/50 hover:bg-orange-soft hover:text-primary"
        >
          <Layers3 className="h-8 w-8" />
          <span className="mt-4 text-sm font-medium">Criar nova página</span>
          <span className="mt-1 text-xs text-muted-foreground">Mais 12 possibilidades</span>
        </button>
      </div>
      <PageNameDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Criar nova página"
        description="Dê um nome fácil de reconhecer no seu dispositivo."
        onSubmit={(name) => void addPage(name)}
      />
      <PageNameDialog
        open={Boolean(editingPage)}
        onOpenChange={(open) => !open && setEditingPage(null)}
        initialName={editingPage?.name ?? ""}
        title="Renomear página"
        description="O novo nome aparecerá no construtor e no celular."
        onSubmit={(name) => {
          if (editingPage) void renamePage(editingPage.id, name);
        }}
      />
    </div>
  );
}

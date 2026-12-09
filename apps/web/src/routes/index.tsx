import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Grid3X3,
  Layers3,
  Plus,
  Server,
  Smartphone,
  Sparkles,
  Zap,
} from "@/lib/icons";
import { DECK_SLOTS, LIBRARY } from "@/lib/deck-data";
import { useDeck } from "@/state/deck-context";
import { PageHeader } from "@/components/tapdeck/page-header";
import { StatusIndicator } from "@/components/tapdeck/status-indicator";
import { DeckIcon } from "@/components/tapdeck/deck-icon";
import { DeckButton } from "@/components/tapdeck/deck-button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Visão geral — Tapdeck" },
      {
        name: "description",
        content: "Gerencie seu Galaxy A10 como um Stream Deck para Windows com o Tapdeck.",
      },
      { property: "og:title", content: "Tapdeck — Seu Windows a um toque" },
      {
        property: "og:description",
        content:
          "Configure atalhos, páginas e ações do seu Deck em uma central simples e elegante.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OverviewPage,
});

function OverviewPage() {
  const { pages, activePage, activity, customButtons, settings } = useDeck();
  const buttonCount = pages.reduce((total, page) => total + page.slots.filter(Boolean).length, 0);
  const stats = [
    {
      label: "Servidor Node.js",
      value: "Online",
      detail: `Porta ${settings.port}`,
      icon: Server,
      status: true,
    },
    {
      label: "Galaxy A10",
      value: "Conectado",
      detail: "Sincronizado agora",
      icon: Smartphone,
      status: true,
    },
    {
      label: "Botões no Deck",
      value: String(buttonCount),
      detail: `${customButtons.length} personalizados`,
      icon: Grid3X3,
    },
    {
      label: "Páginas",
      value: String(pages.length),
      detail: `${DECK_SLOTS} espaços por página`,
      icon: Layers3,
    },
  ];

  return (
    <div className="mx-auto max-w-[1500px] animate-slide-up">
      <PageHeader
        title="Tudo pronto para o seu próximo toque."
        description="Seu Deck está conectado, sincronizado e do jeito que você deixou."
        actions={
          <Link
            to="/deck"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/10 transition hover:bg-primary/90"
          >
            <Grid3X3 className="h-4 w-4" /> Abrir construtor <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumo do sistema">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="surface-panel group p-5 transition hover:border-muted-foreground/30"
          >
            <div className="flex items-start justify-between">
              <div className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface-raised text-muted-foreground transition group-hover:text-primary">
                <stat.icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
              </div>
              {stat.status && <StatusIndicator status="connected" showLabel={false} />}
            </div>
            <p className="mt-5 text-xs text-muted-foreground">{stat.label}</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <p className={cn("text-2xl font-medium tracking-tight", stat.status && "text-lg")}>
                {stat.value}
              </p>
              <p className="font-mono text-[8px] text-muted-foreground/70">{stat.detail}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.8fr)]">
        <section className="surface-panel relative overflow-hidden p-5 sm:p-6">
          <div className="pointer-events-none absolute -right-24 -top-32 h-72 w-72 rounded-full bg-primary/5 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="tech-label text-primary">CONTINUE DE ONDE PAROU</p>
              <h3 className="mt-2 text-lg font-medium tracking-tight">{activePage.name}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {activePage.slots.filter(Boolean).length} de {DECK_SLOTS} espaços preenchidos
              </p>
            </div>
            <Link
              to="/deck"
              className="grid h-9 w-9 place-items-center rounded-lg border border-border text-muted-foreground transition hover:border-primary hover:text-primary"
              aria-label="Editar página atual"
            >
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <Link
            to="/deck"
            className="relative mt-6 block rounded-2xl border border-input bg-background p-3 transition hover:border-primary/30 sm:p-4"
          >
            <div className="grid aspect-[16/7] grid-cols-4 grid-rows-3 gap-2">
              {activePage.slots.map((item, index) =>
                item ? (
                  <DeckButton key={item.id} item={item} compact className="h-full w-full" />
                ) : (
                  <div
                    key={index}
                    className="rounded-lg border border-dashed border-input bg-surface/30"
                  />
                ),
              )}
            </div>
          </Link>
          <div className="relative mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
            <Check className="h-3.5 w-3.5 text-success" /> Alterações salvas neste navegador
          </div>
        </section>

        <div className="grid gap-5">
          <section className="surface-panel p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="tech-label text-muted-foreground">ATIVIDADE RECENTE</p>
                <h3 className="mt-2 text-lg font-medium">Últimas ações</h3>
              </div>
              <Zap className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-5 space-y-1">
              {activity.slice(0, 4).map((entry, index) => (
                <div
                  key={entry.id}
                  className="relative flex gap-3 rounded-lg px-2 py-3 transition hover:bg-surface-raised"
                >
                  {index < Math.min(activity.length, 4) - 1 && (
                    <span className="absolute bottom-[-4px] left-[23px] top-11 w-px bg-border" />
                  )}
                  <div className="relative grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border bg-background text-muted-foreground">
                    <DeckIcon
                      item={{ icon: entry.icon, name: entry.label }}
                      className="h-3.5 w-3.5"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{entry.label}</p>
                    <p className="mt-1 truncate text-[10px] text-muted-foreground">
                      {entry.detail}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[8px] text-muted-foreground/70">
                    {entry.time}
                  </span>
                </div>
              ))}
            </div>
          </section>
          <section
            className="grid gap-4 md:grid-cols-2 xl:grid-cols-1"
            aria-label="Atalhos da biblioteca"
          >
            <Link
              to="/biblioteca"
              className="group surface-panel flex items-center gap-4 p-5 transition hover:border-primary/35"
            >
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-orange-soft text-primary">
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-medium">Explorar biblioteca</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {LIBRARY.length} ações prontas para usar e adaptar.
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary" />
            </Link>
            <Link
              to="/personalizados"
              className="group surface-panel flex items-center gap-4 p-5 transition hover:border-primary/35"
            >
              <div className="grid h-12 w-12 place-items-center rounded-xl border border-border bg-surface-raised text-muted-foreground transition group-hover:text-primary">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-medium">Criar botão personalizado</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Seu ícone, sua cor e a ação que você precisa.
                </p>
              </div>
              <Plus className="h-4 w-4 text-muted-foreground transition group-hover:text-primary" />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

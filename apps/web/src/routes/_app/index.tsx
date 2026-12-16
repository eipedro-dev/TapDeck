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
  type AppIcon,
} from "@/lib/icons";
import type { Device } from "@tapdeck/shared";
import { useServerInfo } from "@/api/queries";
import { ActivityCard } from "@/components/tapdeck/activity-card";
import { PageGrid } from "@/components/tapdeck/page-grid";
import { PageHeader } from "@/components/tapdeck/page-header";
import { StatusIndicator, type ConnectionStatus } from "@/components/tapdeck/status-indicator";
import { useMainDevice } from "@/hooks/use-main-device";
import { useNow } from "@/hooks/use-now";
import { strings } from "@/i18n/pt-br-screens";
import { DECK_SLOTS } from "@/lib/deck";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import { useDeck } from "@/state/deck-context";
import { useServerStatus } from "@/state/server-status";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Visão geral — Tapdeck" },
      {
        name: "description",
        content: "Gerencie seu celular como um Stream Deck para Windows com o Tapdeck.",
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

interface Stat {
  label: string;
  value: string;
  detail: string;
  icon: AppIcon;
  status?: ConnectionStatus;
}

/** Os quatro números do topo. */
function useStats(): Stat[] {
  const { pages, customButtons } = useDeck();
  const { data: serverInfo } = useServerInfo();
  const serverStatus = useServerStatus();
  const device = useMainDevice();
  useNow(30_000);
  const buttonCount = pages.reduce((total, page) => total + page.buttons.length, 0);
  const online = serverStatus === "connected";

  return [
    {
      label: "Servidor do PC",
      value: online ? "Online" : "Reconectando",
      detail: serverInfo ? `Porta ${serverInfo.port}` : "",
      icon: Server,
      status: online ? "connected" : "connecting",
    },
    {
      label: device?.name ?? strings.devices.phone,
      value: device?.online ? "Conectado" : "Desconectado",
      detail: device ? lastSeenDetail(device) : strings.devices.none,
      icon: Smartphone,
      status: device?.online ? "connected" : "disconnected",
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
}

function lastSeenDetail({ online, lastSeenAt }: Device): string {
  if (online) return "Sincronizado agora";
  return lastSeenAt === null ? strings.devices.neverSeen : `Visto ${timeAgo(lastSeenAt)}`;
}

function OverviewPage() {
  const { activePage, library, customButtons } = useDeck();
  const stats = useStats();
  const connected = useMainDevice()?.online;

  return (
    <div className="mx-auto max-w-[1500px] animate-slide-up">
      <PageHeader
        title="Tudo pronto para o seu próximo toque."
        description={
          connected
            ? "Seu Deck está conectado, sincronizado e do jeito que você deixou."
            : "Seu Deck está do jeito que você deixou. Conecte o celular para começar a usar."
        }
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
              {stat.status && <StatusIndicator status={stat.status} showLabel={false} />}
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
                {activePage.buttons.length} de {activePage.rows * activePage.cols} espaços
                preenchidos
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
            <PageGrid page={activePage} className="aspect-[16/7] gap-2" />
          </Link>
          <div className="relative mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
            <Check className="h-3.5 w-3.5 text-success" /> Alterações salvas neste PC
          </div>
        </section>

        <div className="grid gap-5">
          <ActivityCard />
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
                  {library.length - customButtons.length} ações prontas para usar e adaptar.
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

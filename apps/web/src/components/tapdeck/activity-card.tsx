import type { ActivityEntry, IconRef, Page } from "@tapdeck/shared";
import { useActivity } from "@/api/queries";
import { useNow } from "@/hooks/use-now";
import { strings } from "@/i18n/pt-br-screens";
import { Zap } from "@/lib/icons";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import { useDeck } from "@/state/deck-context";
import { DeckIcon } from "./deck-icon";

const VISIBLE = 4;

const iconOf = (pages: Page[], buttonId: string | null): IconRef | undefined =>
  pages.flatMap((page) => page.buttons).find((button) => button.id === buttonId)?.icon;

/** Os últimos toques, do celular ou do "Testar agora". */
export function ActivityCard() {
  const { pages } = useDeck();
  const { data = [] } = useActivity();
  useNow(30_000);
  const entries = data.slice(0, VISIBLE);

  return (
    <section className="surface-panel p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="tech-label text-muted-foreground">ATIVIDADE RECENTE</p>
          <h3 className="mt-2 text-lg font-medium">Últimas ações</h3>
        </div>
        <Zap className="h-4 w-4 text-primary" />
      </div>
      <div className="mt-5 space-y-1">
        {entries.map((entry, index) => (
          <ActivityRow
            key={entry.id}
            entry={entry}
            icon={iconOf(pages, entry.buttonId)}
            last={index === entries.length - 1}
          />
        ))}
        {entries.length === 0 && (
          <p className="px-2 py-6 text-xs leading-relaxed text-muted-foreground">
            {strings.activity.empty}
          </p>
        )}
      </div>
    </section>
  );
}

function ActivityRow({
  entry,
  icon,
  last,
}: {
  entry: ActivityEntry;
  icon: IconRef | undefined;
  last: boolean;
}) {
  const origin = entry.deviceName ?? strings.activity.test;
  return (
    <div className="relative flex gap-3 rounded-lg px-2 py-3 transition hover:bg-surface-raised">
      {!last && <span className="absolute bottom-[-4px] left-[23px] top-11 w-px bg-border" />}
      <div className="relative grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border bg-background text-muted-foreground">
        {icon ? <DeckIcon icon={icon} className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium">{entry.buttonLabel}</p>
        <p
          className={cn(
            "mt-1 truncate text-[10px] text-muted-foreground",
            !entry.ok && "text-destructive",
          )}
        >
          {entry.ok ? origin : `${origin} · ${strings.activity.failed}`}
        </p>
      </div>
      <span className="shrink-0 font-mono text-[8px] text-muted-foreground/70">
        {timeAgo(entry.at)}
      </span>
    </div>
  );
}

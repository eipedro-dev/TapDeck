import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-now";
import { strings } from "@/i18n/pt-br-screens";
import { Pencil, Unplug, type AppIcon } from "@/lib/icons";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "./confirm-dialog";
import { NameDialog } from "./name-dialog";
import { StatusIndicator } from "./status-indicator";

const texts = strings.connections;
const NAME_LIMIT = 64;

interface ConnectionCardProps {
  icon: AppIcon;
  connection: { name: string; online: boolean; lastSeenAt: number | null };
  /** Dados que só este tipo tem, depois da última conexão. */
  details: readonly (readonly [label: string, value: string])[];
  labels: {
    name: string;
    renameTitle: string;
    renameHelp: string;
    remove: string;
    removeTitle: (name: string) => string;
    removeHelp: string;
  };
  onRename: (name: string) => void;
  onRemove: () => void;
}

/** Um PC ou um celular da conta: como está, renomear e remover. */
export function ConnectionCard({
  icon: Icon,
  connection: { name, online, lastSeenAt },
  details,
  labels,
  onRename,
  onRemove,
}: ConnectionCardProps) {
  const [renaming, setRenaming] = useState(false);
  useNow(60_000);
  const lastSeen = lastSeenAt === null ? texts.neverSeen : timeAgo(lastSeenAt);

  return (
    <article className="surface-panel relative overflow-hidden p-6" aria-label={name}>
      {online && (
        <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-success/5 blur-3xl" />
      )}
      <div className="relative flex items-start justify-between">
        <div className="grid h-12 w-12 place-items-center rounded-xl border border-border bg-surface-raised">
          <Icon className={cn("h-5 w-5", online ? "text-primary" : "text-muted-foreground")} />
        </div>
        <StatusIndicator status={online ? "connected" : "disconnected"} />
      </div>
      <h3 className="relative mt-6 truncate text-lg font-medium">{name}</h3>
      <dl className="relative mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5">
        {[[texts.lastSeen, online ? texts.now : lastSeen] as const, ...details].map(
          ([label, value], index) => (
            <div key={label}>
              <dt className="tech-label text-[8px] text-muted-foreground">{label}</dt>
              <dd className={cn("mt-2 text-xs", index > 0 && "font-mono")}>{value}</dd>
            </div>
          ),
        )}
      </dl>
      <div className="relative mt-5 flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setRenaming(true)}
          className="border-input bg-transparent"
        >
          <Pencil /> {texts.rename}
        </Button>
        <ConfirmDialog
          trigger={
            <Button
              size="sm"
              variant="outline"
              className="border-destructive/25 bg-transparent text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Unplug /> {labels.remove}
            </Button>
          }
          title={labels.removeTitle(name)}
          description={labels.removeHelp}
          confirmLabel={labels.remove}
          onConfirm={onRemove}
        />
      </div>
      <NameDialog
        open={renaming}
        onOpenChange={setRenaming}
        title={labels.renameTitle}
        description={labels.renameHelp}
        label={labels.name}
        submitLabel={texts.save}
        initialName={name}
        maxLength={NAME_LIMIT}
        onSubmit={onRename}
      />
    </article>
  );
}

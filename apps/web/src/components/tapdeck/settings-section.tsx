import type { ReactNode } from "react";
import type { AppIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

interface SectionProps {
  icon: AppIcon;
  title: string;
  description: string;
  highlight?: boolean;
  /** Botão ao lado do título. */
  action?: ReactNode;
  children: ReactNode;
}

export function SettingsSection({
  icon: Icon,
  title,
  description,
  highlight,
  action,
  children,
}: SectionProps) {
  return (
    <section className="surface-panel overflow-hidden">
      <div className="flex items-center gap-3 border-b border-border p-5">
        <div
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
            highlight
              ? "bg-orange-soft text-primary"
              : "border border-border bg-surface-raised text-muted-foreground",
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-medium">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Uma linha com um único botão: exportar, importar, sair. */
export function SettingsRow({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: AppIcon;
  title: string;
  description: string;
  action: ReactNode;
}) {
  return (
    <section className="surface-panel flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface-raised text-muted-foreground">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-medium">{title}</h3>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      {action}
    </section>
  );
}

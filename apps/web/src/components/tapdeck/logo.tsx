import { cn } from "@/lib/utils";

export function TapdeckLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative grid h-9 w-9 shrink-0 grid-cols-2 gap-1 rounded-lg bg-primary p-2 shadow-lg shadow-primary/15">
        <span className="rounded-[2px] bg-primary-foreground" />
        <span className="rounded-[2px] bg-primary-foreground/55" />
        <span className="rounded-[2px] bg-primary-foreground/55" />
        <span className="rounded-[2px] bg-primary-foreground" />
      </div>
      {!compact && (
        <div className="min-w-0 leading-none">
          <div className="text-[17px] font-semibold tracking-[-0.035em] text-foreground">
            tap<span className="text-primary">deck</span>
          </div>
          <div className="tech-label mt-1.5 text-[7px] text-muted-foreground">CONTROL CENTER</div>
        </div>
      )}
    </div>
  );
}

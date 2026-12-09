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
      <img src="/favicon.svg" alt="" aria-hidden="true" className="h-9 w-9 shrink-0" />
      {!compact && (
        <div className="min-w-0 leading-none">
          <div className="text-4xl font-semibold tracking-[-0.035em] text-foreground">
            Tap<span className="text-primary">Deck</span>
          </div>
        </div>
      )}
    </div>
  );
}

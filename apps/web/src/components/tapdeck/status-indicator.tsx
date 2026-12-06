import { cn } from "@/lib/utils";

export type ConnectionStatus = "connected" | "disconnected" | "connecting" | "error";

const labels: Record<ConnectionStatus, string> = {
  connected: "Conectado",
  disconnected: "Desconectado",
  connecting: "Conectando",
  error: "Erro de comunicação",
};

export function StatusIndicator({
  status,
  label,
  showLabel = true,
  className,
}: {
  status: ConnectionStatus;
  label?: string;
  showLabel?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-xs text-muted-foreground", className)}>
      <span
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full",
          status === "connected" && "bg-success shadow-[0_0_8px_var(--success)]",
          status === "connecting" && "animate-pulse-soft bg-warning",
          status === "disconnected" && "bg-muted-foreground",
          status === "error" && "bg-destructive",
        )}
      />
      {showLabel && <span>{label ?? labels[status]}</span>}
    </span>
  );
}

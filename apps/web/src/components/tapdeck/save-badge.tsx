import type { RealtimeStatus } from "@/api/realtime";
import { strings } from "@/i18n/pt-br-screens";
import { Check, RefreshCw } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { useDeck } from "@/state/deck-context";
import { useServerStatus } from "@/state/server-status";

type SaveState = "saved" | "saving" | "offline";

const saveState = (saving: boolean, server: RealtimeStatus): SaveState => {
  if (server === "offline") return "offline";
  return saving ? "saving" : "saved";
};

/** Diz se o que está na tela já foi salvo no PC. */
export function SaveBadge() {
  const { saving } = useDeck();
  const state = saveState(saving, useServerStatus());
  const Icon = state === "saved" ? Check : RefreshCw;
  return (
    <span
      role="status"
      className={cn(
        "hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] sm:flex",
        state === "saved"
          ? "border-success/20 bg-success/5 text-success"
          : "border-warning/20 bg-warning/5 text-warning",
      )}
    >
      <Icon className="h-3 w-3" /> {strings.save[state]}
    </span>
  );
}

import type { Pc } from "@tapdeck/shared";
import { strings } from "@/i18n/pt-br-screens";
import { MonitorCog } from "@/lib/icons";
import { formatDate } from "@/lib/time";
import { ConnectionCard } from "./connection-card";

const texts = strings.pcs;

interface PcCardProps {
  pc: Pc;
  onRename: (name: string) => void;
  onRemove: () => void;
}

export function PcCard({ pc, ...actions }: PcCardProps) {
  return (
    <ConnectionCard
      icon={MonitorCog}
      connection={pc}
      details={[
        [texts.since, formatDate(pc.createdAt)],
        [texts.address, pc.host ? `${pc.host}:${pc.port}` : texts.noAddress],
        [texts.version, pc.version ?? "—"],
      ]}
      labels={texts}
      {...actions}
    />
  );
}

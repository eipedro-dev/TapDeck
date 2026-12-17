import type { Device } from "@tapdeck/shared";
import { strings } from "@/i18n/pt-br-screens";
import { Smartphone } from "@/lib/icons";
import { formatDate } from "@/lib/time";
import { ConnectionCard } from "./connection-card";

interface DeviceCardProps {
  device: Device;
  onRename: (name: string) => void;
  onRemove: () => void;
}

export function DeviceCard({ device, ...actions }: DeviceCardProps) {
  return (
    <ConnectionCard
      icon={Smartphone}
      connection={device}
      details={[[strings.devices.since, formatDate(device.createdAt)]]}
      labels={strings.devices}
      {...actions}
    />
  );
}

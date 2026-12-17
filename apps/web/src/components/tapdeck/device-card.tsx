import type { Device } from "@tapdeck/shared";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useNow } from "@/hooks/use-now";
import { strings } from "@/i18n/pt-br-screens";
import { Pencil, Smartphone, Unplug } from "@/lib/icons";
import { formatDate, timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "./confirm-dialog";
import { NameDialog } from "./name-dialog";
import { StatusIndicator } from "./status-indicator";

const texts = strings.devices;
const NAME_LIMIT = 64;

interface DeviceCardProps {
  device: Device;
  onRename: (name: string) => void;
  onRevoke: () => void;
}

export function DeviceCard({ device, onRename, onRevoke }: DeviceCardProps) {
  const [renaming, setRenaming] = useState(false);
  useNow(60_000);
  const lastSeen = device.lastSeenAt === null ? texts.neverSeen : timeAgo(device.lastSeenAt);

  return (
    <article className="surface-panel relative overflow-hidden p-6" aria-label={device.name}>
      {device.online && (
        <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-success/5 blur-3xl" />
      )}
      <div className="relative flex items-start justify-between">
        <div className="grid h-12 w-12 place-items-center rounded-xl border border-border bg-surface-raised">
          <Smartphone
            className={cn("h-5 w-5", device.online ? "text-primary" : "text-muted-foreground")}
          />
        </div>
        <StatusIndicator status={device.online ? "connected" : "disconnected"} />
      </div>
      <h3 className="relative mt-6 truncate text-lg font-medium">{device.name}</h3>
      <dl className="relative mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5">
        <div>
          <dt className="tech-label text-[8px] text-muted-foreground">{texts.lastSeen}</dt>
          <dd className="mt-2 text-xs">{device.online ? texts.now : lastSeen}</dd>
        </div>
        <div>
          <dt className="tech-label text-[8px] text-muted-foreground">{texts.pairedAt}</dt>
          <dd className="mt-2 font-mono text-xs">{formatDate(device.createdAt)}</dd>
        </div>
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
              <Unplug /> {texts.revoke}
            </Button>
          }
          title={texts.revokeTitle(device.name)}
          description={texts.revokeHelp}
          confirmLabel={texts.revoke}
          onConfirm={onRevoke}
        />
      </div>
      <NameDialog
        open={renaming}
        onOpenChange={setRenaming}
        title={texts.renameTitle}
        description={texts.renameHelp}
        label={texts.name}
        submitLabel={texts.save}
        initialName={device.name}
        maxLength={NAME_LIMIT}
        onSubmit={onRename}
      />
    </article>
  );
}

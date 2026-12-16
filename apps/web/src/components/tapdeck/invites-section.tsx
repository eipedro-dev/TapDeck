import type { CreatedInvite, Invite } from "@tapdeck/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { KEYS, useInvites } from "@/api/queries";
import { useServices } from "@/api/services";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { accountStrings } from "@/i18n/pt-br-account";
import { errorMessage } from "@/lib/error-message";
import { Copy, Plus, ShieldCheck } from "@/lib/icons";
import { formatDate } from "@/lib/time";
import { ConfirmDialog } from "./confirm-dialog";
import { FormInput } from "./form-input";
import { SettingsSection } from "./settings-section";

const texts = accountStrings.invites;

/** Quem pode entrar no Tapdeck. Só aparece para o administrador. */
export function InvitesSection() {
  const { api } = useServices();
  const queryClient = useQueryClient();
  const { data: invites = [] } = useInvites();
  const [created, setCreated] = useState<CreatedInvite | null>(null);

  const run = async (change: () => Promise<void>) => {
    try {
      await change();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      void queryClient.invalidateQueries({ queryKey: KEYS.invites });
    }
  };

  return (
    <SettingsSection
      icon={ShieldCheck}
      title={texts.title}
      description={texts.help}
      action={
        <Button
          size="sm"
          onClick={() => void run(async () => setCreated(await api.createInvite()))}
          className="shrink-0"
        >
          <Plus /> {texts.create}
        </Button>
      }
    >
      <ul className="divide-y divide-border">
        {invites.map((invite) => (
          <InviteRow
            key={invite.id}
            invite={invite}
            onCancel={() =>
              void run(async () => {
                await api.cancelInvite(invite.id);
                toast.success(texts.canceled);
              })
            }
          />
        ))}
        {invites.length === 0 && (
          <li className="p-5 text-xs text-muted-foreground">{texts.empty}</li>
        )}
      </ul>
      <Dialog open={created !== null} onOpenChange={() => setCreated(null)}>
        <DialogContent className="border-border bg-popover">
          <DialogHeader>
            <DialogTitle>{texts.createdTitle}</DialogTitle>
            <DialogDescription>{texts.createdHelp}</DialogDescription>
          </DialogHeader>
          {created && <InviteLink url={created.url} />}
        </DialogContent>
      </Dialog>
    </SettingsSection>
  );
}

function InviteRow({ invite, onCancel }: { invite: Invite; onCancel: () => void }) {
  const { createdAt, expiresAt, usedBy } = invite;
  const open = usedBy === null && expiresAt > Date.now();
  const unused = open ? texts.open(formatDate(expiresAt)) : texts.expired;
  return (
    <li className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <p className="truncate text-xs font-medium">{usedBy ? texts.usedBy(usedBy) : unused}</p>
        <p className="mt-1 text-[10px] text-muted-foreground">
          {texts.createdAt(formatDate(createdAt))}
        </p>
      </div>
      {open && (
        <ConfirmDialog
          trigger={
            <Button size="sm" variant="outline" className="border-input bg-transparent">
              {texts.cancel}
            </Button>
          }
          title={texts.cancelTitle}
          description={texts.cancelHelp}
          confirmLabel={texts.cancel}
          onConfirm={onCancel}
        />
      )}
    </li>
  );
}

function InviteLink({ url }: { url: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(texts.copied);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  return (
    <div className="flex items-end gap-3 py-2">
      <div className="flex-1">
        <FormInput
          id="invite-link"
          label={texts.link}
          value={url}
          readOnly
          onFocus={(event) => event.target.select()}
          className="font-mono text-xs"
        />
      </div>
      <Button onClick={() => void copy()}>
        <Copy /> {texts.copy}
      </Button>
    </div>
  );
}

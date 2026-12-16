import { createFileRoute } from "@tanstack/react-router";
import { useAccount } from "@/api/queries";
import { ChangePasswordForm } from "@/components/tapdeck/change-password-form";
import { ExportDeckRow, ImportDeckRow } from "@/components/tapdeck/deck-backup";
import { InvitesSection } from "@/components/tapdeck/invites-section";
import { PageHeader } from "@/components/tapdeck/page-header";
import { SettingsRow, SettingsSection } from "@/components/tapdeck/settings-section";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { accountStrings } from "@/i18n/pt-br-account";
import { LockKeyhole, MonitorCog, Settings2, Unplug } from "@/lib/icons";
import { useSession } from "@/state/use-session";

export const Route = createFileRoute("/_app/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações — Tapdeck" },
      {
        name: "description",
        content: "Cuide da sua conta, dos convites e da cópia do seu Deck.",
      },
      { property: "og:title", content: "Configurações — Tapdeck" },
      {
        property: "og:description",
        content: "Deixe a central de controle do seu Deck do seu jeito.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: account } = useAccount();
  const { leave } = useSession();

  return (
    <div className="mx-auto max-w-[1050px] animate-slide-up">
      <PageHeader
        title="Do seu jeito, sem complicação"
        description="Cuide da sua conta e da cópia do seu Deck."
      />
      <div className="space-y-5">
        <SettingsSection
          icon={Settings2}
          title="Sua conta"
          description="É com ela que você entra na web e no celular."
          highlight
        >
          <dl className="grid gap-5 p-5 sm:grid-cols-3">
            {account &&
              [
                [accountStrings.name, account.name],
                [accountStrings.email, account.email],
                ["Tipo", accountStrings.roles[account.role]],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-2 truncate text-xs">{value}</dd>
                </div>
              ))}
          </dl>
        </SettingsSection>

        {account?.role === "admin" && <InvitesSection />}

        <SettingsSection
          icon={LockKeyhole}
          title={accountStrings.change.title}
          description={accountStrings.change.help}
        >
          <ChangePasswordForm />
        </SettingsSection>

        <SettingsSection
          icon={MonitorCog}
          title="Aparência e idioma"
          description="A experiência visual da central de controle."
        >
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Tema</Label>
              <Select value="dark" disabled>
                <SelectTrigger className="border-input bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">Escuro — identidade Tapdeck</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Idioma</Label>
              <Select value="pt-BR">
                <SelectTrigger className="border-input bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pt-BR">Português (Brasil)</SelectItem>
                  <SelectItem value="en" disabled>
                    English — em breve
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </SettingsSection>

        <ExportDeckRow />
        <ImportDeckRow />
        <SettingsRow
          icon={Unplug}
          title={accountStrings.logout.title}
          description={accountStrings.logout.help}
          action={
            <Button
              variant="outline"
              onClick={() => void leave()}
              className="shrink-0 border-input bg-transparent"
            >
              {accountStrings.logout.submit}
            </Button>
          }
        />
      </div>
    </div>
  );
}

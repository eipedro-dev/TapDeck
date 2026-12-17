import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AUTH_KEY, useServices } from "@/api/services";
import { useServerInfo } from "@/api/queries";
import { PageHeader } from "@/components/tapdeck/page-header";
import { ChangePinForm } from "@/components/tapdeck/pin-forms";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { strings } from "@/i18n/pt-br-screens";
import { errorMessage } from "@/lib/error-message";
import {
  Download,
  LockKeyhole,
  MonitorCog,
  Server,
  Settings2,
  Unplug,
  type AppIcon,
} from "@/lib/icons";
import { cn } from "@/lib/utils";
import { useDeck } from "@/state/deck-context";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações — Tapdeck" },
      {
        name: "description",
        content: "Veja os dados do servidor, troque o PIN e exporte o seu Deck.",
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

interface SectionProps {
  icon: AppIcon;
  title: string;
  description: string;
  highlight?: boolean;
  children: ReactNode;
}

function Section({ icon: Icon, title, description, highlight, children }: SectionProps) {
  return (
    <section className="surface-panel overflow-hidden">
      <div className="flex items-center gap-3 border-b border-border p-5">
        <div
          className={cn(
            "grid h-9 w-9 place-items-center rounded-lg",
            highlight
              ? "bg-orange-soft text-primary"
              : "border border-border bg-surface-raised text-muted-foreground",
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-medium">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

/** Uma linha com um único botão: exportar, sair. */
function ActionRow({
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

function SettingsPage() {
  const { data: info } = useServerInfo();
  const { pages, library, customButtons } = useDeck();
  const logout = useLogout();

  const exportBackup = () => {
    const favorites = library.filter((item) => item.favorite).map((item) => item.key);
    downloadJson("tapdeck-backup.json", { version: 2, pages, customButtons, favorites });
    toast.success("Backup exportado", {
      description: "Suas páginas, botões personalizados e favoritos estão no arquivo JSON.",
    });
  };

  return (
    <div className="mx-auto max-w-[1050px] animate-slide-up">
      <PageHeader
        title="Do seu jeito, sem complicação"
        description="Veja a conexão e cuide do acesso à central do Tapdeck neste computador."
      />
      <div className="space-y-5">
        <Section
          icon={Server}
          title="Servidor e conexão"
          description="Identificação e comunicação na rede local."
          highlight
        >
          <dl className="grid gap-5 p-5 sm:grid-cols-4">
            {[
              ["Nome do PC", info?.serverName],
              ["Endereço na rede", info && (info.host ?? strings.server.noNetwork)],
              ["Porta", info?.port],
              ["Versão", info?.version],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-2 truncate font-mono text-xs">{value}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section
          icon={LockKeyhole}
          title={strings.auth.changeTitle}
          description={strings.auth.changeHelp}
        >
          <ChangePinForm />
        </Section>

        <Section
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
        </Section>

        <ActionRow
          icon={Download}
          title="Exportar uma cópia do seu Deck"
          description="Baixe páginas, botões personalizados e favoritos em um único arquivo."
          action={
            <Button
              variant="outline"
              onClick={exportBackup}
              className="shrink-0 border-input bg-transparent"
            >
              <Download /> Exportar backup
            </Button>
          }
        />
        <ActionRow
          icon={Unplug}
          title={strings.auth.logoutTitle}
          description={strings.auth.logoutHelp}
          action={
            <Button
              variant="outline"
              onClick={() => void logout()}
              className="shrink-0 border-input bg-transparent"
            >
              {strings.auth.logout}
            </Button>
          }
        />
        <p className="flex items-center justify-center gap-2 pb-4 text-center font-mono text-[9px] text-muted-foreground/60">
          <Settings2 className="h-3 w-3" /> TAPDECK {info?.version} · CONFIGURAÇÕES LOCAIS
        </p>
      </div>
    </div>
  );
}

function useLogout() {
  const { api } = useServices();
  const queryClient = useQueryClient();
  return async () => {
    try {
      await api.logout();
    } catch (error) {
      toast.error(errorMessage(error));
      return;
    }
    // Fecha a central primeiro; só então apaga o que ela tinha carregado.
    await queryClient.invalidateQueries({ queryKey: AUTH_KEY });
    queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== AUTH_KEY[0] });
  };
}

function downloadJson(name: string, content: object) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(content, null, 2)], { type: "application/json" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

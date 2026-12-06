import { createFileRoute } from "@tanstack/react-router";
import { BellRing, Download, MonitorCog, Save, Settings2, Smartphone, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/tapdeck/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDeck } from "@/state/deck-context";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações — Tapdeck" },
      { name: "description", content: "Ajuste conexão, notificações e preferências do Tapdeck." },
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

function SettingRow({
  title,
  description,
  checked,
  onCheckedChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={title} />
    </div>
  );
}

function SettingsPage() {
  const { settings, updateSettings, pages, customButtons, favorites } = useDeck();
  const exportBackup = () => {
    const blob = new Blob(
      [JSON.stringify({ version: 1, pages, customButtons, favorites, settings }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "tapdeck-backup.json";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Backup exportado", {
      description: "Suas páginas e preferências estão no arquivo JSON.",
    });
  };

  return (
    <div className="mx-auto max-w-[1050px] animate-slide-up">
      <PageHeader
        title="Do seu jeito, sem complicação"
        description="Ajuste a conexão e escolha como o Tapdeck deve funcionar neste computador."
        actions={
          <Button
            onClick={() =>
              toast.success("Preferências salvas", {
                description: "Tudo pronto. Suas escolhas já estão valendo.",
              })
            }
          >
            <Save /> Salvar alterações
          </Button>
        }
      />
      <div className="space-y-5">
        <section className="surface-panel overflow-hidden">
          <div className="flex items-center gap-3 border-b border-border p-5">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-orange-soft text-primary">
              <Smartphone className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-medium">Dispositivo e conexão</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Identificação e comunicação na rede local.
              </p>
            </div>
          </div>
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="device-name" className="text-xs text-muted-foreground">
                Nome do dispositivo
              </Label>
              <Input
                id="device-name"
                value={settings.deviceName}
                onChange={(event) => updateSettings({ deviceName: event.target.value })}
                className="border-input bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="server-port" className="text-xs text-muted-foreground">
                Porta do servidor
              </Label>
              <Input
                id="server-port"
                inputMode="numeric"
                value={settings.port}
                onChange={(event) =>
                  updateSettings({ port: event.target.value.replace(/\D/g, "").slice(0, 5) })
                }
                className="border-input bg-background font-mono"
              />
            </div>
          </div>
          <div className="divide-y divide-border border-t border-border px-5">
            <SettingRow
              title="Conectar automaticamente"
              description="Procurar o Galaxy A10 assim que o servidor for iniciado."
              checked={settings.autoConnect}
              onCheckedChange={(autoConnect) => updateSettings({ autoConnect })}
            />
            <SettingRow
              title="Iniciar com o Windows"
              description="Abrir o servidor Tapdeck ao ligar o computador."
              checked={settings.launchOnStartup}
              onCheckedChange={(launchOnStartup) => updateSettings({ launchOnStartup })}
            />
          </div>
        </section>

        <section className="surface-panel overflow-hidden">
          <div className="flex items-center gap-3 border-b border-border p-5">
            <div className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-surface-raised text-muted-foreground">
              <BellRing className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-medium">Feedback e notificações</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Escolha quando o Tapdeck deve chamar sua atenção.
              </p>
            </div>
          </div>
          <div className="divide-y divide-border px-5">
            <SettingRow
              title="Notificações de ações"
              description="Avisar quando uma ação for executada ou um dispositivo conectar."
              checked={settings.notifications}
              onCheckedChange={(notifications) => updateSettings({ notifications })}
            />
            <SettingRow
              title="Sons de confirmação"
              description="Reproduzir um som discreto ao sincronizar o Deck."
              checked={settings.sounds}
              onCheckedChange={(sounds) => updateSettings({ sounds })}
            />
          </div>
        </section>

        <section className="surface-panel overflow-hidden">
          <div className="flex items-center gap-3 border-b border-border p-5">
            <div className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-surface-raised text-muted-foreground">
              <MonitorCog className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-medium">Aparência e idioma</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                A experiência visual da central de controle.
              </p>
            </div>
          </div>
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
        </section>

        <section className="surface-panel flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface-raised text-muted-foreground">
              <Download className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-medium">Exportar uma cópia do seu Deck</h3>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
                Baixe páginas, botões personalizados, favoritos e preferências em um único arquivo.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={exportBackup}
            className="shrink-0 border-input bg-transparent"
          >
            <Download /> Exportar backup
          </Button>
        </section>
        <p className="flex items-center justify-center gap-2 pb-4 text-center font-mono text-[9px] text-muted-foreground/60">
          <Settings2 className="h-3 w-3" /> TAPDECK 1.4.0 · CONFIGURAÇÕES LOCAIS
        </p>
      </div>
    </div>
  );
}

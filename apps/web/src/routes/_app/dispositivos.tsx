import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useDevices, usePcs } from "@/api/queries";
import { DeviceCard } from "@/components/tapdeck/device-card";
import { DeviceLoginDialog } from "@/components/tapdeck/device-login-dialog";
import { PageHeader } from "@/components/tapdeck/page-header";
import { PcCard } from "@/components/tapdeck/pc-card";
import { Button } from "@/components/ui/button";
import { strings } from "@/i18n/pt-br-screens";
import { MonitorCog, PlugZap, ShieldCheck, Smartphone, Wifi, type AppIcon } from "@/lib/icons";
import { useConnectionActions } from "@/state/use-connection-actions";

export const Route = createFileRoute("/_app/dispositivos")({
  head: () => ({
    meta: [
      { title: "Dispositivos e conexão — Tapdeck" },
      {
        name: "description",
        content: "Vincule os seus PCs e conecte os celulares que controlam eles.",
      },
      { property: "og:title", content: "Dispositivos e conexão — Tapdeck" },
      { property: "og:description", content: "Seus PCs e celulares, na sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DevicesPage,
});

const STEPS = [
  ["Vincule o PC", "Baixe o Tapdeck no PC e abra. O navegador mostra um código: confira e aceite."],
  ["Instale no celular", "Abra a página “Baixar o app” pelo navegador do celular."],
  [
    "Conecte o celular",
    "Na mesma rede Wi-Fi do PC, clique em “Conectar celular” e escaneie o QR Code.",
  ],
] as const;

function DevicesPage() {
  const { data: pcs = [] } = usePcs();
  const { data: devices = [] } = useDevices();
  const { renamePc, unlinkPc, renameDevice, removeDevice } = useConnectionActions();
  const [connecting, setConnecting] = useState(false);

  return (
    <div className="mx-auto max-w-[1400px] animate-slide-up">
      <PageHeader
        title="Perto. Local. Conectado."
        description="O toque vai do celular direto ao PC, pelo Wi-Fi. A nuvem só guarda o seu Deck."
        actions={
          <>
            <Button variant="outline" asChild className="border-input bg-transparent">
              <Link to="/vincular">
                <MonitorCog /> {strings.pcs.link}
              </Link>
            </Button>
            <Button onClick={() => setConnecting(true)}>
              <PlugZap /> {strings.deviceLogin.open}
            </Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {pcs.map((pc) => (
          <PcCard
            key={pc.id}
            pc={pc}
            onRename={(name) => void renamePc(pc, name)}
            onRemove={() => void unlinkPc(pc)}
          />
        ))}
        {pcs.length === 0 && <Empty icon={MonitorCog} {...strings.pcs} />}
        {devices.map((device) => (
          <DeviceCard
            key={device.id}
            device={device}
            onRename={(name) => void renameDevice(device, name)}
            onRemove={() => void removeDevice(device)}
          />
        ))}
        {devices.length === 0 && <Empty icon={Smartphone} {...strings.devices} />}
        <HowToConnect />
      </div>

      <DeviceLoginDialog open={connecting} onOpenChange={setConnecting} devices={devices} />
    </div>
  );
}

function Empty({
  icon: Icon,
  empty,
  emptyHelp,
}: {
  icon: AppIcon;
  empty: string;
  emptyHelp: string;
}) {
  return (
    <section className="grid place-items-center rounded-xl border border-dashed border-input bg-surface/30 p-6 text-center">
      <div>
        <Icon className="mx-auto h-7 w-7 text-muted-foreground" />
        <h3 className="mt-4 text-sm font-medium">{empty}</h3>
        <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">
          {emptyHelp}
        </p>
      </div>
    </section>
  );
}

function HowToConnect() {
  return (
    <section className="surface-panel p-6">
      <div className="flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-orange-soft text-primary">
          <Wifi className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-medium">Como conectar</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Uma vez só em cada aparelho.{" "}
            <Link to="/baixar" className="text-primary hover:underline">
              Baixar o app
            </Link>
          </p>
        </div>
      </div>
      <ol className="mt-6 space-y-5">
        {STEPS.map(([title, text], index) => (
          <li key={title} className="flex gap-4">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-background font-mono text-[9px] text-primary">
              {index + 1}
            </span>
            <div>
              <p className="text-xs font-medium">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex items-center gap-2 rounded-lg border border-success/15 bg-success/5 p-3 text-[11px] text-muted-foreground">
        <ShieldCheck className="h-4 w-4 shrink-0 text-success" /> Cada PC só aceita os celulares da
        sua conta, na mesma rede.
      </div>
    </section>
  );
}

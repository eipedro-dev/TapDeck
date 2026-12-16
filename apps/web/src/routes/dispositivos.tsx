import type { Device, ServerInfo } from "@tapdeck/shared";
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { KEYS, useDevices, useServerInfo } from "@/api/queries";
import { useServices } from "@/api/services";
import { DeviceCard } from "@/components/tapdeck/device-card";
import { PageHeader } from "@/components/tapdeck/page-header";
import { PairingDialog } from "@/components/tapdeck/pairing-dialog";
import { StatusIndicator } from "@/components/tapdeck/status-indicator";
import { Button } from "@/components/ui/button";
import { strings } from "@/i18n/pt-br-screens";
import { PlugZap, Server, ShieldCheck, Smartphone, Wifi } from "@/lib/icons";
import { useServerStatus } from "@/state/server-status";
import { useOptimisticChange } from "@/state/use-optimistic-change";

export const Route = createFileRoute("/dispositivos")({
  head: () => ({
    meta: [
      { title: "Dispositivos e conexão — Tapdeck" },
      {
        name: "description",
        content: "Conecte, renomeie e remova os celulares que controlam este PC.",
      },
      { property: "og:title", content: "Dispositivos e conexão — Tapdeck" },
      { property: "og:description", content: "Conexão local simples, segura e transparente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DevicesPage,
});

const STEPS = [
  ["Use a mesma rede Wi-Fi", "Conecte o PC e o celular à mesma rede."],
  ["Abra o Tapdeck no celular", "Na tela Conexão, toque em “Escanear QR Code”."],
  ["Aponte para o código", "Clique em “Conectar aparelho” aqui e escaneie o QR Code."],
] as const;

function DevicesPage() {
  const { api } = useServices();
  const { data: devices = [] } = useDevices();
  const { data: serverInfo } = useServerInfo();
  const change = useOptimisticChange<Device[]>(KEYS.devices);
  const [pairing, setPairing] = useState(false);

  const rename = async ({ id }: Device, name: string) => {
    const renamed = await change({
      send: () => api.renameDevice(id, name),
      preview: (current) =>
        current.map((device) => (device.id === id ? { ...device, name } : device)),
    });
    if (renamed) toast.success(strings.devices.renamed);
  };

  const revoke = async ({ id, name }: Device) => {
    const revoked = await change({
      send: () => api.revokeDevice(id),
      preview: (current) => current.filter((device) => device.id !== id),
    });
    if (revoked) toast.success(strings.devices.revoked(name));
  };

  const pairButton = (
    <Button onClick={() => setPairing(true)}>
      <PlugZap /> {strings.pairing.open}
    </Button>
  );

  return (
    <div className="mx-auto max-w-[1400px] animate-slide-up">
      <PageHeader
        title="Perto. Local. Conectado."
        description="Seu computador e seu celular conversam pela rede local, sem sair da sua casa."
        actions={pairButton}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <ServerCard info={serverInfo} />
        {devices.map((device) => (
          <DeviceCard
            key={device.id}
            device={device}
            onRename={(name) => void rename(device, name)}
            onRevoke={() => void revoke(device)}
          />
        ))}
        {devices.length === 0 && (
          <section className="grid place-items-center rounded-xl border border-dashed border-input bg-surface/30 p-6 text-center">
            <div>
              <Smartphone className="mx-auto h-7 w-7 text-muted-foreground" />
              <h3 className="mt-4 text-sm font-medium">{strings.devices.empty}</h3>
              <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">
                {strings.devices.emptyHelp}
              </p>
            </div>
          </section>
        )}
        <HowToConnect />
      </div>

      <PairingDialog open={pairing} onOpenChange={setPairing} devices={devices} />
    </div>
  );
}

function ServerCard({ info }: { info: ServerInfo | undefined }) {
  const online = useServerStatus() === "connected";
  const details = info && [
    ["ENDEREÇO LOCAL", info.host ?? strings.server.noNetwork],
    ["PORTA", info.port],
    ["VERSÃO", info.version],
  ];
  return (
    <section className="surface-panel p-6">
      <div className="flex items-start justify-between">
        <div className="grid h-12 w-12 place-items-center rounded-xl border border-border bg-surface-raised">
          <Server className="h-5 w-5 text-primary" />
        </div>
        <StatusIndicator status={online ? "connected" : "connecting"} />
      </div>
      <h3 className="mt-6 text-lg font-medium">{info?.serverName ?? strings.server.thisPc}</h3>
      <p className="mt-1 text-sm text-muted-foreground">Servidor do Tapdeck</p>
      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5">
        {details?.map(([label, value]) => (
          <div key={label}>
            <dt className="tech-label text-[8px] text-muted-foreground">{label}</dt>
            <dd className="mt-2 font-mono text-xs">{value}</dd>
          </div>
        ))}
      </dl>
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
          <h3 className="text-sm font-medium">Como conectar um dispositivo</h3>
          <p className="mt-1 text-xs text-muted-foreground">Leva menos de um minuto.</p>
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
        <ShieldCheck className="h-4 w-4 shrink-0 text-success" /> Apenas dispositivos na sua rede
        local podem se conectar.
      </div>
    </section>
  );
}

import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Check,
  ChevronRight,
  CircleAlert,
  MonitorCog,
  PlugZap,
  RefreshCw,
  Server,
  ShieldCheck,
  Smartphone,
  Unplug,
  Wifi,
} from "lucide-react";
import { PageHeader } from "@/components/tapdeck/page-header";
import { StatusIndicator, type ConnectionStatus } from "@/components/tapdeck/status-indicator";
import { Button } from "@/components/ui/button";
import { useDeck } from "@/state/deck-context";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/dispositivos")({
  head: () => ({
    meta: [
      { title: "Dispositivos e conexão — Tapdeck" },
      {
        name: "description",
        content: "Acompanhe a conexão local entre o servidor Windows e o Samsung Galaxy A10.",
      },
      { property: "og:title", content: "Dispositivos e conexão — Tapdeck" },
      { property: "og:description", content: "Conexão local simples, segura e transparente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DevicesPage,
});

function DevicesPage() {
  const { settings, recordActivity } = useDeck();
  const [status, setStatus] = useState<ConnectionStatus>("connected");
  const [lastCheck, setLastCheck] = useState("Agora");

  const testConnection = () => {
    setStatus("connecting");
    window.setTimeout(() => {
      setStatus("connected");
      setLastCheck("Agora");
      recordActivity("Conexão verificada", "Galaxy A10 · 24 ms", "RefreshCw");
      toast.success("Conexão estável", { description: "O Galaxy A10 respondeu em 24 ms." });
    }, 1400);
  };

  const disconnect = () => {
    setStatus("disconnected");
    toast.info("Galaxy A10 desconectado", { description: "Você pode reconectar quando quiser." });
  };

  return (
    <div className="mx-auto max-w-[1400px] animate-slide-up">
      <PageHeader
        title="Perto. Local. Conectado."
        description="Seu computador e seu celular conversam pela rede local, sem sair da sua casa."
        actions={
          <Button onClick={testConnection} disabled={status === "connecting"}>
            <RefreshCw className={cn(status === "connecting" && "animate-spin")} />{" "}
            {status === "connecting" ? "Verificando..." : "Testar conexão"}
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="surface-panel p-6">
          <div className="flex items-start justify-between">
            <div className="grid h-12 w-12 place-items-center rounded-xl border border-border bg-surface-raised">
              <Server className="h-5 w-5 text-primary" />
            </div>
            <StatusIndicator status="connected" />
          </div>
          <h3 className="mt-6 text-lg font-medium">Servidor Windows</h3>
          <p className="mt-1 text-sm text-muted-foreground">Node.js · computador deste navegador</p>
          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5">
            <div>
              <dt className="tech-label text-[8px] text-muted-foreground">ENDEREÇO LOCAL</dt>
              <dd className="mt-2 font-mono text-xs">192.168.0.104</dd>
            </div>
            <div>
              <dt className="tech-label text-[8px] text-muted-foreground">PORTA</dt>
              <dd className="mt-2 font-mono text-xs">{settings.port}</dd>
            </div>
            <div>
              <dt className="tech-label text-[8px] text-muted-foreground">VERSÃO</dt>
              <dd className="mt-2 font-mono text-xs">Node 22.14.0</dd>
            </div>
            <div>
              <dt className="tech-label text-[8px] text-muted-foreground">TEMPO ATIVO</dt>
              <dd className="mt-2 font-mono text-xs">02h 18min</dd>
            </div>
          </dl>
        </section>

        <section
          className={cn(
            "surface-panel relative overflow-hidden p-6 transition",
            status === "error" && "border-destructive/40",
          )}
        >
          {status === "connected" && (
            <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-success/5 blur-3xl" />
          )}
          <div className="relative flex items-start justify-between">
            <div className="grid h-12 w-12 place-items-center rounded-xl border border-border bg-surface-raised">
              <Smartphone
                className={cn(
                  "h-5 w-5",
                  status === "connected" ? "text-primary" : "text-muted-foreground",
                )}
              />
            </div>
            <StatusIndicator status={status} />
          </div>
          <h3 className="relative mt-6 text-lg font-medium">{settings.deviceName}</h3>
          <p className="relative mt-1 text-sm text-muted-foreground">
            Samsung Galaxy A10 · Android 11
          </p>
          <dl className="relative mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5">
            <div>
              <dt className="tech-label text-[8px] text-muted-foreground">ÚLTIMA CONEXÃO</dt>
              <dd className="mt-2 font-mono text-xs">
                {status === "connected" ? "Agora" : "Hoje, 14:32"}
              </dd>
            </div>
            <div>
              <dt className="tech-label text-[8px] text-muted-foreground">LATÊNCIA</dt>
              <dd className="mt-2 font-mono text-xs">{status === "connected" ? "24 ms" : "—"}</dd>
            </div>
            <div>
              <dt className="tech-label text-[8px] text-muted-foreground">SINCRONIZAÇÃO</dt>
              <dd className="mt-2 flex items-center gap-1.5 text-xs">
                {status === "connected" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-success" /> Em dia
                  </>
                ) : (
                  "Pausada"
                )}
              </dd>
            </div>
            <div>
              <dt className="tech-label text-[8px] text-muted-foreground">ÚLTIMO TESTE</dt>
              <dd className="mt-2 font-mono text-xs">{lastCheck}</dd>
            </div>
          </dl>
          <div className="relative mt-5 flex gap-2">
            {status === "disconnected" || status === "error" ? (
              <Button size="sm" onClick={testConnection}>
                <PlugZap /> Reconectar
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={disconnect}
                disabled={status === "connecting"}
                className="border-input bg-transparent"
              >
                <Unplug /> Desconectar
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setStatus("error")}
              className="ml-auto text-muted-foreground"
              title="Visualizar estado de erro"
            >
              <CircleAlert /> Diagnóstico
            </Button>
          </div>
        </section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.1fr]">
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
            {[
              ["Use a mesma rede Wi-Fi", "Conecte o Windows e o Galaxy A10 à mesma rede."],
              ["Abra o Tapdeck no celular", "O aplicativo procura o servidor automaticamente."],
              ["Confirme a identificação", "Verifique o nome do computador e toque em Conectar."],
            ].map(([title, text], index) => (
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
            <ShieldCheck className="h-4 w-4 shrink-0 text-success" /> Apenas dispositivos na sua
            rede local podem se conectar.
          </div>
        </section>

        <section className="surface-panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <p className="tech-label text-muted-foreground">DIAGNÓSTICO</p>
              <h3 className="mt-1.5 text-sm font-medium">Atividade da conexão</h3>
            </div>
            <MonitorCog className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="bg-background/70 p-5 font-mono text-[10px] leading-6">
            <p className="text-muted-foreground">
              <span className="text-muted-foreground/50">14:48:22</span>{" "}
              <span className="text-success">INFO</span> Servidor iniciado na porta {settings.port}
            </p>
            <p className="text-muted-foreground">
              <span className="text-muted-foreground/50">14:48:25</span>{" "}
              <span className="text-success">INFO</span> Galaxy A10 identificado em 192.168.0.108
            </p>
            <p className="text-muted-foreground">
              <span className="text-muted-foreground/50">14:48:26</span>{" "}
              <span className="text-success">SYNC</span> 5 páginas sincronizadas com sucesso
            </p>
            <p className="text-muted-foreground">
              <span className="text-muted-foreground/50">14:50:11</span>{" "}
              <span className="text-primary">DECK</span> Página Geral atualizada
            </p>
            <p className="text-muted-foreground">
              <span className="text-muted-foreground/50">14:52:08</span>{" "}
              <span className="text-warning">PING</span> Resposta do dispositivo em 24ms
            </p>
          </div>
          <button
            onClick={testConnection}
            className="flex w-full cursor-pointer items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground transition hover:bg-surface-raised hover:text-foreground"
          >
            Executar nova verificação <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </section>
      </div>
    </div>
  );
}

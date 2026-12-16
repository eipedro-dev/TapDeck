import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Grid3X3,
  Layers3,
  LayoutDashboard,
  LibraryBig,
  Menu,
  MonitorCog,
  Settings2,
  Shapes,
  Smartphone,
  Wifi,
  X,
  type AppIcon,
} from "@/lib/icons";
import type { RealtimeStatus } from "@/api/realtime";
import { useMainConnections } from "@/hooks/use-main-connections";
import { strings } from "@/i18n/pt-br-screens";
import { cn } from "@/lib/utils";
import { useCloudStatus } from "@/state/cloud-status";
import { useDeck } from "@/state/deck-context";
import { AccountBadge } from "./account-badge";
import { TapdeckLogo } from "./logo";
import { StatusIndicator, type ConnectionStatus } from "./status-indicator";

const NAV_ITEMS = [
  { title: "Visão geral", url: "/", icon: LayoutDashboard },
  { title: "Meu Deck", url: "/deck", icon: Grid3X3 },
  { title: "Biblioteca de botões", url: "/biblioteca", icon: LibraryBig },
  { title: "Meus botões personalizados", url: "/personalizados", icon: Shapes },
  { title: "Gerenciamento de páginas", url: "/paginas", icon: Layers3 },
  { title: "Dispositivos", url: "/dispositivos", icon: Smartphone },
  { title: "Baixar o app", url: "/baixar", icon: Download },
  { title: "Configurações", url: "/configuracoes", icon: Settings2 },
] as const;

const TITLES: Record<string, { title: string; eyebrow: string }> = {
  "/": { title: "Visão geral", eyebrow: "CENTRAL DE CONTROLE" },
  "/deck": { title: "Meu Deck", eyebrow: "CONSTRUTOR VISUAL" },
  "/biblioteca": { title: "Biblioteca de botões", eyebrow: "AÇÕES PRONTAS" },
  "/personalizados": { title: "Botões personalizados", eyebrow: "SUAS AÇÕES" },
  "/paginas": { title: "Gerenciamento de páginas", eyebrow: "ORGANIZAÇÃO DO DECK" },
  "/dispositivos": { title: "Dispositivos", eyebrow: "PCS E CELULARES" },
  "/configuracoes": { title: "Configurações", eyebrow: "PREFERÊNCIAS" },
};

const CLOUD_STATUS: Record<RealtimeStatus, ConnectionStatus> = {
  connected: "connected",
  connecting: "connecting",
  offline: "error",
};

/** A nuvem, o PC e o celular, como aparecem no menu e no topo. */
function useConnections() {
  const cloud = useCloudStatus();
  const { pc, device } = useMainConnections();
  const statusOf = (connection?: { online: boolean }): ConnectionStatus =>
    connection?.online ? "connected" : "disconnected";
  return {
    cloud: { status: CLOUD_STATUS[cloud], label: strings.cloud[cloud] },
    pc: { status: statusOf(pc), label: pc?.name ?? strings.pcs.none },
    device: { status: statusOf(device), label: device?.name ?? strings.devices.none },
  };
}

function SidebarConnection({
  icon: Icon,
  status,
  label,
}: {
  icon: AppIcon;
  status: ConnectionStatus;
  label: string;
}) {
  return (
    <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
      <Icon className={cn("h-3.5 w-3.5 shrink-0", status === "connected" && "text-success")} />
      <span className="truncate">{label}</span>
    </div>
  );
}

function SidebarContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { cloud, pc, device } = useConnections();
  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex h-[73px] shrink-0 items-center border-b border-sidebar-border px-5",
          collapsed && "justify-center px-0",
        )}
      >
        <TapdeckLogo compact={collapsed} />
      </div>
      <nav aria-label="Navegação principal" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {!collapsed && (
          <p className="tech-label mb-3 px-3 text-[8px] text-muted-foreground/60">
            ESPAÇO DE TRABALHO
          </p>
        )}
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.url;
          return (
            <Link
              key={item.url}
              to={item.url}
              title={collapsed ? item.title : undefined}
              onClick={onNavigate}
              className={cn(
                "group relative flex h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                active && "bg-orange-soft text-foreground",
                collapsed && "justify-center px-0",
              )}
            >
              {active && <span className="absolute left-0 h-5 w-0.5 rounded-full bg-primary" />}
              <item.icon
                className={cn(
                  "h-[18px] w-[18px] shrink-0 transition-colors",
                  active && "text-primary",
                )}
                strokeWidth={1.7}
              />
              {!collapsed && <span className="truncate">{item.title}</span>}
            </Link>
          );
        })}
      </nav>
      <div className={cn("border-t border-sidebar-border p-4", collapsed && "px-3")}>
        {!collapsed ? (
          <div className="rounded-xl border border-sidebar-border bg-background/50 p-3">
            <div className="flex items-center justify-between">
              <StatusIndicator {...cloud} />
              <Wifi
                className={cn(
                  "h-3.5 w-3.5 text-muted-foreground",
                  cloud.status === "connected" && "text-success",
                )}
              />
            </div>
            <SidebarConnection icon={MonitorCog} {...pc} />
            <SidebarConnection icon={Smartphone} {...device} />
          </div>
        ) : (
          <div
            className="flex flex-col items-center gap-3"
            title={[cloud, pc, device].map(({ label }) => label).join(" · ")}
          >
            <StatusIndicator status={cloud.status} showLabel={false} />
            <MonitorCog
              className={cn(
                "h-4 w-4 text-muted-foreground",
                pc.status === "connected" && "text-success",
              )}
            />
            <Smartphone
              className={cn(
                "h-4 w-4 text-muted-foreground",
                device.status === "connected" && "text-success",
              )}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const current = TITLES[pathname] ?? TITLES["/"]!;
  const { pc, device } = useConnections();
  const { library, customButtons } = useDeck();
  const eyebrow =
    pathname === "/biblioteca"
      ? `${library.length - customButtons.length} ${current.eyebrow}`
      : current.eyebrow;

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-300 md:block",
          collapsed ? "w-[76px]" : "w-[236px]",
        )}
      >
        <SidebarContent collapsed={collapsed} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            aria-label="Fechar menu"
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-[278px] border-r border-sidebar-border bg-sidebar shadow-2xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-md p-2 text-muted-foreground hover:bg-accent"
              aria-label="Fechar navegação"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-[73px] items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              className="rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir navegação"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              className="hidden rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground md:block"
              onClick={() => setCollapsed((value) => !value)}
              aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
            <div className="min-w-0">
              <p className="tech-label hidden text-[7px] text-muted-foreground/60 sm:block">
                {eyebrow}
              </p>
              <h1 className="truncate text-base font-medium tracking-tight">{current.title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden items-center gap-4 border-r border-border pr-4 lg:flex">
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <MonitorCog className="h-4 w-4" />
                <StatusIndicator {...pc} />
              </span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <Smartphone className="h-4 w-4" />
                <StatusIndicator {...device} />
              </span>
            </div>
            <Link
              to="/configuracoes"
              aria-label="Abrir configurações"
              className="rounded-lg p-2.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
            >
              <Settings2 className="h-[18px] w-[18px]" />
            </Link>
            <AccountBadge />
          </div>
        </header>
        <main className="min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

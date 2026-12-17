import { EVENTS, LayoutChanged, NAMESPACES, type Unsubscribe } from "@tapdeck/shared";
import { io } from "socket.io-client";
import type { RenewSession } from "./session";

export type RealtimeStatus = "connecting" | "connected" | "offline";

export interface RealtimeListeners {
  onStatus(status: RealtimeStatus): void;
  onLayoutChanged(revision: number): void;
  /** Um PC ou celular entrou, saiu, mudou de nome ou de situação. */
  onConnectionsChanged(): void;
  onActivity(): void;
}

/** Avisos da nuvem. Devolve a função que encerra a conexão. */
export type SubscribeRealtime = (listeners: RealtimeListeners) => Unsubscribe;

const RETRY_MS = 2_000;

export const createRealtime =
  (renew: RenewSession): SubscribeRealtime =>
  (listeners) => {
    const socket = io(NAMESPACES.web, { forceNew: true, reconnectionDelayMax: 10_000 });
    let retry: number | undefined;
    let closed = false;
    const connectLater = () => {
      // A tela pode ter fechado enquanto a sessão era renovada.
      if (!closed) retry = window.setTimeout(() => socket.connect(), RETRY_MS);
    };

    listeners.onStatus("connecting");
    socket.on("connect", () => listeners.onStatus("connected"));
    socket.on("connect_error", () => {
      listeners.onStatus("offline");
      // Sem rede, o Socket.IO tenta de novo sozinho. Recusado pela nuvem, não: quase sempre é só o
      // acesso que venceu. Se a sessão acabou de vez, a tela de entrada aparece e encerra isto.
      if (socket.active) return;
      renew().then((renewed) => {
        if (renewed) connectLater();
      }, connectLater);
    });
    socket.on("disconnect", () => {
      listeners.onStatus("connecting");
      // Quando é a nuvem que encerra, o Socket.IO também não tenta de novo.
      if (!socket.active) connectLater();
    });

    socket.on(EVENTS.layoutChanged, (data: unknown) => {
      const changed = LayoutChanged.safeParse(data);
      if (changed.success) listeners.onLayoutChanged(changed.data.revision);
    });
    for (const event of [EVENTS.syncChanged, EVENTS.pcPresence, EVENTS.devicePresence]) {
      socket.on(event, () => listeners.onConnectionsChanged());
    }
    socket.on(EVENTS.activityNew, () => listeners.onActivity());
    return () => {
      closed = true;
      window.clearTimeout(retry);
      socket.removeAllListeners();
      socket.disconnect();
    };
  };

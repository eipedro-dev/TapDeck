import { EVENTS, LayoutChanged, NAMESPACES, type Unsubscribe } from "@tapdeck/shared";
import { io } from "socket.io-client";

export type RealtimeStatus = "connecting" | "connected" | "offline";

export interface RealtimeListeners {
  onStatus(status: RealtimeStatus): void;
  onLayoutChanged(revision: number): void;
  onDevicesChanged(): void;
  onActivity(): void;
}

/** Avisos do servidor. Devolve a função que encerra a conexão. */
export type SubscribeRealtime = (listeners: RealtimeListeners) => Unsubscribe;

export const subscribeRealtime: SubscribeRealtime = (listeners) => {
  const socket = io(NAMESPACES.admin, { forceNew: true, reconnectionDelayMax: 10_000 });
  listeners.onStatus("connecting");
  socket.on("connect", () => listeners.onStatus("connected"));
  socket.on("connect_error", () => listeners.onStatus("offline"));
  socket.on("disconnect", () => {
    listeners.onStatus("connecting");
    // Quando é o servidor que encerra, o Socket.IO não tenta de novo sozinho.
    if (!socket.active) socket.connect();
  });
  socket.on(EVENTS.layoutChanged, (data: unknown) => {
    const changed = LayoutChanged.safeParse(data);
    if (changed.success) listeners.onLayoutChanged(changed.data.revision);
  });
  socket.on(EVENTS.devicePresence, () => listeners.onDevicesChanged());
  socket.on(EVENTS.activityNew, () => listeners.onActivity());
  return () => {
    socket.removeAllListeners();
    socket.disconnect();
  };
};

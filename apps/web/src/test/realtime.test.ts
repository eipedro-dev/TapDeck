import { EVENTS } from "@tapdeck/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRealtime } from "@/api/realtime";

const RETRY_MS = 2_000;

/** O bastante do Socket.IO para dizer o que a nuvem mandou. */
const socket = vi.hoisted(() => {
  const handlers = new Map<string, (data?: unknown) => void>();
  return {
    active: true,
    on: (event: string, handler: (data?: unknown) => void) => handlers.set(event, handler),
    receive: (event: string, data?: unknown) => handlers.get(event)?.(data),
    removeAllListeners: () => handlers.clear(),
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
});
vi.mock("socket.io-client", () => ({ io: () => socket }));

function subscribe(renew = vi.fn(async () => true)) {
  const listeners = {
    onStatus: vi.fn(),
    onLayoutChanged: vi.fn(),
    onConnectionsChanged: vi.fn(),
    onActivity: vi.fn(),
  };
  return { renew, ...listeners, close: createRealtime(renew)(listeners) };
}

describe("realtime connection", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    socket.active = true;
  });
  afterEach(() => vi.useRealTimers());

  it("tells each notice to who cares about it", () => {
    const realtime = subscribe();
    socket.receive("connect");
    expect(realtime.onStatus.mock.calls).toEqual([["connecting"], ["connected"]]);

    socket.receive(EVENTS.layoutChanged, { revision: 7 });
    socket.receive(EVENTS.layoutChanged, { revision: "seven" });
    expect(realtime.onLayoutChanged.mock.calls).toEqual([[7]]);

    socket.receive(EVENTS.syncChanged);
    socket.receive(EVENTS.pcPresence);
    socket.receive(EVENTS.devicePresence);
    expect(realtime.onConnectionsChanged).toHaveBeenCalledTimes(3);

    socket.receive(EVENTS.activityNew);
    expect(realtime.onActivity).toHaveBeenCalledOnce();
  });

  it("leaves the retry to Socket.IO when the network is gone", async () => {
    const realtime = subscribe();
    socket.receive("connect_error");
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(realtime.onStatus).toHaveBeenLastCalledWith("offline");
    expect(realtime.renew).not.toHaveBeenCalled();
    expect(socket.connect).not.toHaveBeenCalled();
  });

  it("renews the session and connects again when the cloud refuses it", async () => {
    const realtime = subscribe();
    socket.active = false;
    socket.receive("connect_error");
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(realtime.renew).toHaveBeenCalledOnce();
    expect(socket.connect).toHaveBeenCalledOnce();
  });

  it("stops when the session is over, and insists when it could not ask", async () => {
    socket.active = false;
    subscribe(vi.fn(async () => false));
    socket.receive("connect_error");
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(socket.connect).not.toHaveBeenCalled();

    subscribe(vi.fn(() => Promise.reject(new Error("offline"))));
    socket.receive("connect_error");
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(socket.connect).toHaveBeenCalledOnce();
  });

  it("connects again when the cloud closes the connection", async () => {
    const realtime = subscribe();
    socket.active = false;
    socket.receive("disconnect");
    expect(realtime.onStatus).toHaveBeenLastCalledWith("connecting");
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(socket.connect).toHaveBeenCalledOnce();
  });

  it("does not come back after the screen is closed", async () => {
    const realtime = subscribe();
    socket.active = false;
    socket.receive("connect_error");
    realtime.close();
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(socket.disconnect).toHaveBeenCalledOnce();
    expect(socket.connect).not.toHaveBeenCalled();
  });
});

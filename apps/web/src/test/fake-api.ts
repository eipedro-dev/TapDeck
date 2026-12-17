import {
  DEFAULT_LAYOUT,
  LIBRARY,
  type ActivityEntry,
  type AuthState,
  type Button,
  type Device,
  type Layout,
  type LibraryItem,
  type Page,
  type TapdeckApi,
  type TapdeckAuthApi,
} from "@tapdeck/shared";
import { vi } from "vitest";
import { ApiError } from "@/api/api-error";
import type { RealtimeListeners } from "@/api/realtime";
import type { Services } from "@/api/services";
import { withMovedButton } from "@/lib/layout-edits";

export const FAKE_PIN = "123456";

export const device = (overrides: Partial<Device> = {}): Device => ({
  id: "device-1",
  name: "Galaxy A10",
  createdAt: Date.UTC(2026, 11, 1, 12),
  lastSeenAt: Date.now() - 5 * 60_000,
  online: true,
  ...overrides,
});

export const activity = (overrides: Partial<ActivityEntry> = {}): ActivityEntry => ({
  id: 1,
  deviceId: "device-1",
  deviceName: "Galaxy A10",
  buttonId: "main-1",
  buttonLabel: "Chrome",
  actionType: "open_app",
  ok: true,
  errorCode: null,
  durationMs: 12,
  at: Date.now() - 5 * 60_000,
  ...overrides,
});

interface FakeState {
  auth: AuthState;
  layout: Layout;
  library: LibraryItem[];
  devices: Device[];
  activity: ActivityEntry[];
}

/** O servidor em memória: guarda o estado e responde como o de verdade, inclusive nas recusas. */
export function createFakeServer(initial: Partial<FakeState> = {}) {
  const state: FakeState = {
    auth: { configured: true, authenticated: true },
    layout: structuredClone(DEFAULT_LAYOUT),
    library: structuredClone(LIBRARY) as LibraryItem[],
    devices: [],
    activity: [],
    ...initial,
  };
  const listeners = new Set<RealtimeListeners>();
  let nextId = 1;
  const newId = (prefix: string) => `${prefix}-new-${nextId++}`;

  const found = <T>(item: T | undefined): T => {
    if (!item) throw new ApiError("NOT_FOUND");
    return item;
  };
  const findPage = (id: string): Page => found(state.layout.pages.find((page) => page.id === id));
  const findButton = (id: string): Button =>
    found(state.layout.pages.flatMap((page) => page.buttons).find((button) => button.id === id));
  const findItem = (key: string): LibraryItem =>
    found(state.library.find((item) => item.key === key));
  const layoutChanged = () => {
    state.layout = { ...state.layout, revision: state.layout.revision + 1 };
    listeners.forEach((listener) => listener.onLayoutChanged(state.layout.revision));
  };
  const checkPin = (pin: string) => {
    if (pin !== FAKE_PIN) throw new ApiError("UNAUTHORIZED");
  };

  const api: TapdeckApi & TapdeckAuthApi = {
    getState: async () => state.auth,
    setupPin: async () => void (state.auth = { configured: true, authenticated: true }),
    login: async ({ pin }) => {
      checkPin(pin);
      state.auth = { configured: true, authenticated: true };
    },
    changePin: async ({ currentPin }) => checkPin(currentPin),
    logout: async () => void (state.auth = { configured: true, authenticated: false }),

    getLayout: async () => structuredClone(state.layout),
    createPage: async ({ name, rows = 3, cols = 4, copyFrom }) => {
      const id = newId("page");
      const position = state.layout.pages.length;
      const buttons = copyFrom
        ? findPage(copyFrom).buttons.map((button) => ({ ...button, id: newId("b"), pageId: id }))
        : [];
      const page: Page = { id, name, rows, cols, position, buttons };
      state.layout.pages.push(page);
      layoutChanged();
      return page;
    },
    updatePage: async (id, input) => {
      const page = Object.assign(findPage(id), input);
      layoutChanged();
      return page;
    },
    deletePage: async (id) => {
      findPage(id);
      state.layout.pages = state.layout.pages.filter((page) => page.id !== id);
      layoutChanged();
    },
    reorderPages: async ({ ids }) => {
      state.layout.pages = ids.map(findPage);
      layoutChanged();
    },
    createButton: async (pageId, input) => {
      const button: Button = { ...input, id: newId("button"), pageId };
      findPage(pageId).buttons.push(button);
      layoutChanged();
      return button;
    },
    updateButton: async (id, input) => {
      const button = Object.assign(findButton(id), input);
      layoutChanged();
      return structuredClone(button);
    },
    moveButton: async (id, target) => {
      state.layout = withMovedButton(state.layout, id, target);
      layoutChanged();
      return findButton(id);
    },
    deleteButton: async (id) => {
      const page = findPage(findButton(id).pageId);
      page.buttons = page.buttons.filter((button) => button.id !== id);
      layoutChanged();
    },
    testButton: async () => ({ ok: true, durationMs: 10 }),

    listLibrary: async () => structuredClone(state.library),
    createLibraryItem: async (input) => {
      const item = { ...input, key: newId("item"), template: null, custom: true, favorite: false };
      state.library.push(item);
      return item;
    },
    updateLibraryItem: async (key, input) => Object.assign(findItem(key), input),
    deleteLibraryItem: async (key) => {
      findItem(key);
      state.library = state.library.filter((item) => item.key !== key);
    },
    setFavorite: async (key, favorite) => void Object.assign(findItem(key), { favorite }),

    listDevices: async () => structuredClone(state.devices),
    renameDevice: async (id, name) =>
      Object.assign(found(state.devices.find((item) => item.id === id)), { name }),
    revokeDevice: async (id) => {
      state.devices = state.devices.filter((item) => item.id !== id);
    },
    createPairing: async () => ({
      qrPayload: "tapdeck://pair?host=192.168.0.10&port=3737&code=abcdefabcdefabcdef&v=1",
      host: "192.168.0.10",
      port: 3737,
      expiresAt: Date.now() + 120_000,
    }),
    listActivity: async () => ({ items: state.activity, nextCursor: null }),
    getServerInfo: async () => ({
      serverName: "PC-DA-SALA",
      version: "0.1.0",
      protocolVersion: 1,
      port: 3737,
      host: "192.168.0.10",
    }),
  };
  for (const name of Object.keys(api) as Array<keyof typeof api>) vi.spyOn(api, name);

  const services: Services = {
    api,
    subscribe: (listener) => {
      listeners.add(listener);
      listener.onStatus("connected");
      return () => listeners.delete(listener);
    },
  };

  return {
    state,
    api: vi.mocked(api),
    services,
    /** Avisa a web, como o servidor faz pelo Socket.IO. */
    emit: (send: (listener: RealtimeListeners) => void) => listeners.forEach(send),
  };
}

export type FakeServer = ReturnType<typeof createFakeServer>;

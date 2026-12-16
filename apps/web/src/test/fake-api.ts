import {
  DEFAULT_LAYOUT,
  LIBRARY,
  type Account,
  type ActivityEntry,
  type Button,
  type Device,
  type Invite,
  type Layout,
  type LibraryItem,
  type Page,
  type Pc,
  type TapdeckApi,
  type TapdeckAuthApi,
} from "@tapdeck/shared";
import { vi } from "vitest";
import { ApiError } from "@/api/api-error";
import type { RealtimeListeners } from "@/api/realtime";
import type { Services } from "@/api/services";
import { withMovedButton } from "@/lib/layout-edits";

export const ANA: Account = {
  id: "ana",
  name: "Ana Clara Souza",
  email: "ana@example.com",
  role: "admin",
};
export const PASSWORD = "uma frase bem comprida";
export const INVITE = "convite-de-teste-1234";
export const LINK_CODE = "ABCD-2345";

export const pc = (overrides: Partial<Pc> = {}): Pc => ({
  id: "pc-1",
  name: "PC-DA-SALA",
  online: true,
  host: "192.168.0.10",
  port: 3737,
  version: "0.2.0",
  createdAt: Date.UTC(2026, 10, 20, 12),
  lastSeenAt: Date.now() - 5 * 60_000,
  ...overrides,
});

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
  account: Account | null;
  layout: Layout;
  library: LibraryItem[];
  pcs: Pc[];
  devices: Device[];
  activity: ActivityEntry[];
  invites: Invite[];
}

/** A nuvem em memória: guarda o estado e responde como o de verdade, inclusive nas recusas. */
export function createFakeServer(initial: Partial<FakeState> = {}) {
  const state: FakeState = {
    account: ANA,
    layout: structuredClone(DEFAULT_LAYOUT),
    library: structuredClone(LIBRARY) as LibraryItem[],
    pcs: [],
    devices: [],
    activity: [],
    invites: [],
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
  const connectionsChanged = () => listeners.forEach((listener) => listener.onConnectionsChanged());

  const api: TapdeckApi & TapdeckAuthApi = {
    getAccount: async () => {
      if (!state.account) throw new ApiError("UNAUTHORIZED");
      return state.account;
    },
    signup: async ({ invite, name, email }) => {
      if (invite !== INVITE) throw new ApiError("SIGNUP_REFUSED");
      return (state.account = { id: "new", name, email, role: "member" });
    },
    login: async ({ email, password }) => {
      if (email !== ANA.email || password !== PASSWORD) throw new ApiError("UNAUTHORIZED");
      return (state.account = ANA);
    },
    logout: async () => void (state.account = null),
    requestPasswordReset: async () => {},
    resetPassword: async () => void (state.account = null),
    changePassword: async ({ currentPassword }) => {
      if (currentPassword !== PASSWORD) throw new ApiError("FORBIDDEN");
    },

    getLayout: async () => structuredClone(state.layout),
    importDeck: async ({ pages, customButtons }) => {
      state.layout = { revision: state.layout.revision + 1, pages };
      state.library = [...state.library.filter((item) => !item.custom), ...customButtons];
      return structuredClone(state.layout);
    },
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
    createDeviceLogin: async () => ({
      qrPayload: "tapdeck://login?code=codigo-de-teste-1234",
      expiresAt: Date.now() + 120_000,
    }),
    listPcs: async () => structuredClone(state.pcs),
    renamePc: async (id, name) =>
      Object.assign(found(state.pcs.find((item) => item.id === id)), { name }),
    unlinkPc: async (id) => {
      state.pcs = state.pcs.filter((item) => item.id !== id);
    },
    findPcLink: async (code) => {
      if (code !== LINK_CODE) throw new ApiError("PAIRING_INVALID");
      return { name: "PC-DA-SALA", expiresAt: Date.now() + 600_000 };
    },
    approvePcLink: async () => {
      state.pcs.push(pc());
      connectionsChanged();
    },
    listActivity: async () => ({ items: state.activity, nextCursor: null }),
    listInvites: async () => structuredClone(state.invites),
    createInvite: async () => {
      const invite = {
        id: newId("invite"),
        createdAt: Date.now(),
        expiresAt: Date.now() + 1_000_000,
      };
      state.invites.unshift({ ...invite, usedBy: null });
      return { ...invite, usedBy: null, url: `https://tapdeck.example/cadastro#convite=${INVITE}` };
    },
    cancelInvite: async (id) => {
      state.invites = state.invites.filter((invite) => invite.id !== id);
    },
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
    /** Avisa a web, como a nuvem faz pelo Socket.IO. */
    emit: (send: (listener: RealtimeListeners) => void) => listeners.forEach(send),
  };
}

export type FakeServer = ReturnType<typeof createFakeServer>;

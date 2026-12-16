import {
  AccountSchema,
  ActivityEntrySchema,
  ButtonSchema,
  CreatedInvite,
  DeviceLogin,
  DeviceSchema,
  InviteSchema,
  LayoutSchema,
  LibraryItemSchema,
  PageSchema,
  PcSchema,
  PendingPcLink,
  type TapdeckApi,
  type TapdeckAuthApi,
} from "@tapdeck/shared";
import { z } from "zod";
import { isUnauthorized } from "./api-error";
import { request, type Method } from "./request";
import type { RenewSession } from "./session";

const ActivityPageSchema = z.object({
  items: z.array(ActivityEntrySchema),
  nextCursor: z.number().int().nullable(),
});
const Nothing = z.unknown().transform(() => undefined);

const id = encodeURIComponent;

/** A central web falando com a nuvem. */
export function createHttpApi(renew: RenewSession): TapdeckApi & TapdeckAuthApi {
  /** Pedido da conta aberta. O acesso vale poucos minutos: se venceu, renova e tenta de novo. */
  const send = async <T>(
    method: Method,
    path: string,
    schema: z.ZodType<T>,
    body?: object,
  ): Promise<T> => {
    try {
      return await request(method, path, schema, body);
    } catch (error) {
      if (!isUnauthorized(error) || !(await renew())) throw error;
      return request(method, path, schema, body);
    }
  };

  return {
    // Estes quatro são de quem ainda não entrou: não há sessão para renovar.
    signup: (input) => request("POST", "/auth/signup", AccountSchema, input),
    login: (input) => request("POST", "/auth/login", AccountSchema, input),
    requestPasswordReset: (input) => request("POST", "/auth/password/forgot", Nothing, input),
    resetPassword: (input) => request("POST", "/auth/password/reset", Nothing, input),

    getAccount: () => send("GET", "/auth/me", AccountSchema),
    changePassword: (input) => send("POST", "/auth/password", Nothing, input),
    logout: () => send("POST", "/auth/logout", Nothing),

    getLayout: () => send("GET", "/layout", LayoutSchema),
    importDeck: (backup) => send("POST", "/layout/import", LayoutSchema, backup),
    createPage: (input) => send("POST", "/pages", PageSchema, input),
    updatePage: (page, input) => send("PATCH", `/pages/${id(page)}`, PageSchema, input),
    deletePage: (page) => send("DELETE", `/pages/${id(page)}`, Nothing),
    reorderPages: (input) => send("PUT", "/pages/reorder", Nothing, input),
    createButton: (page, input) => send("POST", `/pages/${id(page)}/buttons`, ButtonSchema, input),
    updateButton: (button, input) => send("PATCH", `/buttons/${id(button)}`, ButtonSchema, input),
    moveButton: (button, input) => send("POST", `/buttons/${id(button)}/move`, ButtonSchema, input),
    deleteButton: (button) => send("DELETE", `/buttons/${id(button)}`, Nothing),

    listLibrary: () => send("GET", "/library", z.array(LibraryItemSchema)),
    createLibraryItem: (input) => send("POST", "/library", LibraryItemSchema, input),
    updateLibraryItem: (key, input) =>
      send("PATCH", `/library/${id(key)}`, LibraryItemSchema, input),
    deleteLibraryItem: (key) => send("DELETE", `/library/${id(key)}`, Nothing),
    setFavorite: (key, favorite) =>
      send("PUT", `/library/${id(key)}/favorite`, Nothing, { favorite }),

    listDevices: () => send("GET", "/devices", z.array(DeviceSchema)),
    renameDevice: (device, name) => send("PATCH", `/devices/${id(device)}`, DeviceSchema, { name }),
    revokeDevice: (device) => send("DELETE", `/devices/${id(device)}`, Nothing),
    createDeviceLogin: () => send("POST", "/devices/login-code", DeviceLogin),

    listPcs: () => send("GET", "/pcs", z.array(PcSchema)),
    renamePc: (pc, name) => send("PATCH", `/pcs/${id(pc)}`, PcSchema, { name }),
    unlinkPc: (pc) => send("DELETE", `/pcs/${id(pc)}`, Nothing),
    findPcLink: (code) => send("POST", "/pcs/link/find", PendingPcLink, { code }),
    approvePcLink: (code) => send("POST", "/pcs/link/approve", Nothing, { code }),

    listActivity: ({ cursor, limit } = {}) => {
      const query = new URLSearchParams();
      if (cursor !== undefined) query.set("cursor", String(cursor));
      if (limit !== undefined) query.set("limit", String(limit));
      return send("GET", `/activity?${query}`, ActivityPageSchema);
    },

    listInvites: () => send("GET", "/invites", z.array(InviteSchema)),
    createInvite: () => send("POST", "/invites", CreatedInvite),
    cancelInvite: (invite) => send("DELETE", `/invites/${id(invite)}`, Nothing),
  };
}

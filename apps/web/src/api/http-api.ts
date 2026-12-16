import {
  ActivityEntrySchema,
  ApiErrorBody,
  ButtonPressResult,
  ButtonSchema,
  DeviceSchema,
  LayoutSchema,
  LibraryItemSchema,
  PageSchema,
  PairingSessionSchema,
  ServerInfoSchema,
  type TapdeckApi,
  type TapdeckAuthApi,
} from "@tapdeck/shared";
import { z } from "zod";
import { ApiError } from "./api-error";

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

const ActivityPageSchema = z.object({
  items: z.array(ActivityEntrySchema),
  nextCursor: z.number().int().nullable(),
});
const AuthStateSchema = z.object({ configured: z.boolean(), authenticated: z.boolean() });
const Nothing = z.unknown().transform(() => undefined);

/** Faz o pedido e confere a resposta com o contrato. A sessão vai sozinha, no cookie. */
async function request<T>(
  method: Method,
  path: string,
  schema: z.ZodType<T>,
  body?: object,
): Promise<T> {
  let response: Response;
  let content: unknown;
  try {
    response = await fetch(`/api${path}`, {
      method,
      ...(body && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    const text = await response.text();
    content = text ? JSON.parse(text) : undefined;
  } catch {
    throw new ApiError("UNREACHABLE");
  }
  if (!response.ok) {
    const error = ApiErrorBody.safeParse(content);
    // Sem o corpo do contrato, quem respondeu não foi o servidor: em desenvolvimento, é o proxy
    // do Vite avisando que ele está desligado.
    throw error.success
      ? new ApiError(error.data.code, error.data.details)
      : new ApiError("UNREACHABLE");
  }
  return schema.parse(content);
}

const id = encodeURIComponent;

/** A central web falando com o servidor do PC. */
export function createHttpApi(): TapdeckApi & TapdeckAuthApi {
  return {
    getState: () => request("GET", "/auth/me", AuthStateSchema),
    setupPin: (input) => request("POST", "/setup/pin", Nothing, input),
    login: (input) => request("POST", "/auth/login", Nothing, input),
    changePin: (input) => request("POST", "/auth/pin", Nothing, input),
    logout: () => request("POST", "/auth/logout", Nothing),

    getLayout: () => request("GET", "/layout", LayoutSchema),
    createPage: (input) => request("POST", "/pages", PageSchema, input),
    updatePage: (page, input) => request("PATCH", `/pages/${id(page)}`, PageSchema, input),
    deletePage: (page) => request("DELETE", `/pages/${id(page)}`, Nothing),
    reorderPages: (input) => request("PUT", "/pages/reorder", Nothing, input),
    createButton: (page, input) =>
      request("POST", `/pages/${id(page)}/buttons`, ButtonSchema, input),
    updateButton: (button, input) =>
      request("PATCH", `/buttons/${id(button)}`, ButtonSchema, input),
    moveButton: (button, input) =>
      request("POST", `/buttons/${id(button)}/move`, ButtonSchema, input),
    deleteButton: (button) => request("DELETE", `/buttons/${id(button)}`, Nothing),
    testButton: (button) => request("POST", `/buttons/${id(button)}/test`, ButtonPressResult),

    listLibrary: () => request("GET", "/library", z.array(LibraryItemSchema)),
    createLibraryItem: (input) => request("POST", "/library", LibraryItemSchema, input),
    updateLibraryItem: (key, input) =>
      request("PATCH", `/library/${id(key)}`, LibraryItemSchema, input),
    deleteLibraryItem: (key) => request("DELETE", `/library/${id(key)}`, Nothing),
    setFavorite: (key, favorite) =>
      request("PUT", `/library/${id(key)}/favorite`, Nothing, { favorite }),

    listDevices: () => request("GET", "/devices", z.array(DeviceSchema)),
    renameDevice: (device, name) =>
      request("PATCH", `/devices/${id(device)}`, DeviceSchema, { name }),
    revokeDevice: (device) => request("DELETE", `/devices/${id(device)}`, Nothing),
    createPairing: () => request("POST", "/pairing", PairingSessionSchema),
    listActivity: ({ cursor, limit } = {}) => {
      const query = new URLSearchParams();
      if (cursor !== undefined) query.set("cursor", String(cursor));
      if (limit !== undefined) query.set("limit", String(limit));
      return request("GET", `/activity?${query}`, ActivityPageSchema);
    },
    getServerInfo: () => request("GET", "/server-info", ServerInfoSchema),
  };
}

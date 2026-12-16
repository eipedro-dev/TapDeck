import { DEFAULT_LAYOUT } from "@tapdeck/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createHttpApi } from "@/api/http-api";

const answer = (status: number, body?: unknown) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(
    async () =>
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
      }),
  );

const button = DEFAULT_LAYOUT.pages[0]!.buttons[0]!;

describe("HTTP client", () => {
  afterEach(() => vi.restoreAllMocks());
  const api = createHttpApi();

  it("reads the layout checked against the contract", async () => {
    const fetch = answer(200, DEFAULT_LAYOUT);
    await expect(api.getLayout()).resolves.toEqual(DEFAULT_LAYOUT);
    expect(fetch).toHaveBeenCalledWith("/api/layout", { method: "GET" });
  });

  it("refuses an answer outside the contract", async () => {
    answer(200, { pages: "none" });
    await expect(api.getLayout()).rejects.toThrow();
  });

  it("sends JSON and accepts an empty answer", async () => {
    const fetch = answer(204);
    await expect(api.login({ pin: "123456" })).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledWith("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"pin":"123456"}',
    });
  });

  it("escapes ids in the path", async () => {
    const fetch = answer(200, button);
    await api.updateButton("a/b", { label: "Novo" });
    expect(fetch.mock.calls[0]?.[0]).toBe("/api/buttons/a%2Fb");
  });

  it("keeps the code and the details of a refusal", async () => {
    answer(429, {
      code: "RATE_LIMITED",
      message: "Too many attempts",
      details: { retryAfterSeconds: 30 },
    });
    await expect(api.login({ pin: "123456" })).rejects.toMatchObject({
      code: "RATE_LIMITED",
      details: { retryAfterSeconds: 30 },
    });
  });

  it("reports an unreachable server: no network or no contract in the error", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(api.getState()).rejects.toMatchObject({ code: "UNREACHABLE" });
    answer(502);
    await expect(api.getState()).rejects.toMatchObject({ code: "UNREACHABLE" });
  });

  it("sends only the filters that were given", async () => {
    const fetch = answer(200, { items: [], nextCursor: null });
    await api.listActivity({ limit: 8 });
    await api.listActivity({ cursor: 3, limit: 8 });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      "/api/activity?limit=8",
      "/api/activity?cursor=3&limit=8",
    ]);
  });
});

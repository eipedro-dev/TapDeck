import { DEFAULT_LAYOUT } from "@tapdeck/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createHttpApi } from "@/api/http-api";
import { createSessionRenewal } from "@/api/session";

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
  const renew = vi.fn(async () => false);
  const api = createHttpApi(renew);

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
    const input = { email: "ana@example.com" };
    await expect(api.requestPasswordReset(input)).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledWith("/api/auth/password/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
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
    await expect(api.login({ email: "ana@example.com", password: "x" })).rejects.toMatchObject({
      code: "RATE_LIMITED",
      details: { retryAfterSeconds: 30 },
    });
  });

  it("reports an unreachable server: no network or no contract in the error", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(api.getAccount()).rejects.toMatchObject({ code: "UNREACHABLE" });
    answer(502);
    await expect(api.getAccount()).rejects.toMatchObject({ code: "UNREACHABLE" });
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

  describe("session", () => {
    const EXPIRED = { code: "UNAUTHORIZED", message: "Session ended" };

    it("renews an expired access once and repeats the request", async () => {
      const fetch = answer(200, DEFAULT_LAYOUT);
      fetch.mockResolvedValueOnce(new Response(JSON.stringify(EXPIRED), { status: 401 }));
      renew.mockResolvedValueOnce(true);

      await expect(api.getLayout()).resolves.toEqual(DEFAULT_LAYOUT);
      expect(renew).toHaveBeenCalledTimes(1);
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it("gives up when the session is over, and never renews at the login", async () => {
      const fetch = answer(401, EXPIRED);
      renew.mockClear();

      await expect(api.getLayout()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
      expect(fetch).toHaveBeenCalledTimes(1);
      await expect(api.login({ email: "ana@example.com", password: "x" })).rejects.toMatchObject({
        code: "UNAUTHORIZED",
      });
      expect(renew).toHaveBeenCalledTimes(1);
    });

    it("shares one renewal between requests that expire together", async () => {
      const fetch = answer(204);
      const renewSession = createSessionRenewal();

      await expect(Promise.all([renewSession(), renewSession()])).resolves.toEqual([true, true]);
      expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/auth/refresh", { method: "POST" });

      fetch.mockResolvedValueOnce(new Response(JSON.stringify(EXPIRED), { status: 401 }));
      await expect(renewSession()).resolves.toBe(false);
      fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
      await expect(renewSession()).rejects.toMatchObject({ code: "UNREACHABLE" });
    });
  });
});

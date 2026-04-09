// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();

  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("api client auth", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (globalThis.localStorage) {
      globalThis.localStorage.clear();
    }
  });

  it("uses bearer auth from localStorage for authenticated requests", async () => {
    localStorage.setItem("auth_token", "jwt-token-123");

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ markets: [], pagination: { page: 1, limit: 20, total: 0, hasMore: false } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    await api.listMarkets({ status: "active", page: 1, limit: 20 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, options] = fetchMock.mock.calls[0];
    const headers = options?.headers as Record<string, string>;

    expect(headers.Authorization).toBe("Bearer jwt-token-123");
  });

  it("uses api key auth when provided for market creation", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            id: 1,
            title: "Will this test pass?",
            status: "active",
            createdAt: new Date().toISOString(),
            outcomes: [
              { id: 1, title: "Yes", odds: 50, totalBets: 0 },
              { id: 2, title: "No", odds: 50, totalBets: 0 },
            ],
            totalMarketBets: 0,
            participantCount: 0,
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        ),
      );

    await api.createMarket("Will this test pass?", "", ["Yes", "No"], undefined, "api-key-xyz");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, options] = fetchMock.mock.calls[0];
    const headers = options?.headers as Record<string, string>;

    expect(headers.Authorization).toBe("ApiKey api-key-xyz");
  });
});

describe("cn", () => {
  it("joins truthy class names only", () => {
    expect(cn("a", undefined, "b", false, null, "c")).toBe("a b c");
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "../src/lib/api";
import { getProductSource, loadProductSource } from "../src/lib/gifts/productSource";

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("maintenance regressions", () => {
  it("distinguishes a valid missing membership from a broken server response", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("null"))
      .mockResolvedValueOnce(new Response("<html>Bad gateway</html>"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(api.view("test-membership")).resolves.toBeNull();
    await expect(api.view("test-membership")).rejects.toBeInstanceOf(ApiError);
  });

  it("bounds slow read requests instead of leaving exchange loading stuck", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", (_url: string, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init.signal!.addEventListener("abort", () => reject(new Error("Aborted")), { once: true });
    }));
    const check = expect(api.view("test-membership")).rejects.toThrow("Couldn't reach the server");
    await vi.advanceTimersByTimeAsync(15_000);
    await check;
  });

  it("retries added gift loading after a temporary failure, retaining the built-in catalog", async () => {
    const mock = vi.fn()
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ asin: "B0TEST0001", title: "Test gift", brand: "Test", price: 20, category: "home", image_url: null }])));
    vi.stubGlobal("fetch", mock);
    const first = await loadProductSource();
    expect(first).toBe(getProductSource());
    expect(await first.get("B0TEST0001")).toBeNull();
    const second = await loadProductSource();
    expect(await second.get("B0TEST0001")).toMatchObject({ name: "Test gift", price: 20 });
    expect(mock).toHaveBeenCalledTimes(2);
  });
});

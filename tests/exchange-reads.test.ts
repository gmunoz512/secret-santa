import { describe, expect, it, vi } from "vitest";
import { createExchangeReader } from "../src/lib/exchangeReads";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

describe("shared exchange reads", () => {
  it("deduplicates overlapping reads for the exact same membership", async () => {
    const response = deferred<string>();
    const fetchView = vi.fn(() => response.promise);
    const reader = createExchangeReader(fetchView);
    const overview = reader.read("membership-a");
    const detail = reader.read("membership-a");
    expect(detail).toBe(overview);
    response.resolve("roster-a");
    await expect(overview).resolves.toBe("roster-a");
    expect(fetchView).toHaveBeenCalledTimes(1);
  });

  it("never shares results between different participant tokens", async () => {
    const fetchView = vi.fn(async (token: string) => token);
    const reader = createExchangeReader(fetchView);
    await expect(Promise.all([reader.read("a"), reader.read("b")])).resolves.toEqual(["a", "b"]);
    expect(fetchView).toHaveBeenCalledTimes(2);
  });

  it("reuses recent data within the supplied freshness window, then refreshes", async () => {
    let clock = 0;
    const fetchView = vi.fn().mockResolvedValueOnce("first").mockResolvedValueOnce("second");
    const reader = createExchangeReader<string>(fetchView, () => clock);
    await expect(reader.read("a")).resolves.toBe("first");
    clock = 9_999;
    await expect(reader.read("a", "join", 10_000)).resolves.toBe("first");
    expect(fetchView).toHaveBeenCalledTimes(1);
    clock = 10_000;
    await expect(reader.read("a", "join", 10_000)).resolves.toBe("second");
    expect(fetchView).toHaveBeenCalledTimes(2);
  });

  it("forces a new read after a mutation and rejects stale results from older requests", async () => {
    const old = deferred<string>();
    const fresh = deferred<string>();
    const fetchView = vi.fn().mockReturnValueOnce(old.promise).mockReturnValueOnce(fresh.promise);
    const reader = createExchangeReader<string>(fetchView);
    const first = reader.read("a");
    await Promise.resolve();
    const updated = reader.read("a", "force");
    fresh.resolve("updated");
    await expect(updated).resolves.toBe("updated");
    old.resolve("stale");
    await expect(first).resolves.toBe("updated");
    await expect(reader.read("a", "join", 10_000)).resolves.toBe("updated");
    expect(fetchView).toHaveBeenCalledTimes(2);
  });

  it("does not reuse successful data after a newer request fails, and permits recovery", async () => {
    const fetchView = vi.fn().mockResolvedValueOnce("initial").mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce("recovered");
    const reader = createExchangeReader<string>(fetchView);
    await reader.read("a");
    await expect(reader.read("a", "force")).rejects.toThrow("offline");
    await expect(reader.read("a", "join", 10_000)).resolves.toBe("recovered");
    expect(fetchView).toHaveBeenCalledTimes(3);
  });

  it("discards requests from a previous identity even when the same token is reopened", async () => {
    const old = deferred<string>();
    const fetchView = vi.fn().mockReturnValueOnce(old.promise).mockResolvedValueOnce("new session");
    const reader = createExchangeReader<string>(fetchView);
    const first = reader.read("a");
    const check = expect(first).rejects.toThrow("Exchange access changed.");
    await Promise.resolve();
    reader.clear();
    await expect(reader.read("a")).resolves.toBe("new session");
    old.resolve("old session");
    await check;
  });

  it("drops removed memberships, preserves allowed ones and prevents late removed reads from resurfacing", async () => {
    const old = deferred<string>();
    const fetchView = vi.fn().mockReturnValueOnce(old.promise).mockResolvedValueOnce("b").mockResolvedValueOnce("reopened a");
    const reader = createExchangeReader<string>(fetchView);
    const first = reader.read("a");
    const check = expect(first).rejects.toThrow("Exchange access changed.");
    await reader.read("b");
    reader.retain(new Set(["b"]));
    await expect(reader.read("b", "join", 10_000)).resolves.toBe("b");
    await expect(reader.read("a")).resolves.toBe("reopened a");
    old.resolve("removed a");
    await check;
    expect(fetchView).toHaveBeenCalledTimes(3);
  });
});

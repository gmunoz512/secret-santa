import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../src/lib/api";
import { createExchangeReader } from "../src/lib/exchangeReads";
const revision = "a".repeat(64);
const view = { exchange: { name: "Synthetic exchange" }, me: { id: "member" }, participants: [], my_wishlist: [] };
const full = (r = revision) => new Response(JSON.stringify({ kind: "full", revision: r, view }));
const unchanged = (r = revision) => new Response(JSON.stringify({ kind: "unchanged", revision: r }));
afterEach(() => vi.unstubAllGlobals());

describe("conditional exchange payloads", () => {
  it("only sends a validator from the same token and reuses the same view on an unchanged reply", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(full()).mockResolvedValueOnce(unchanged()).mockResolvedValueOnce(full("b".repeat(64)));
    vi.stubGlobal("fetch", fetchMock);
    const reader = createExchangeReader(api.viewSnapshot);
    const first = await reader.read("a");
    expect(await reader.read("a")).toBe(first);
    await reader.read("b");
    expect(fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body))).toEqual([
      { p_token: "a", p_revision: null }, { p_token: "a", p_revision: revision }, { p_token: "b", p_revision: null },
    ]);
  });
  it("refreshes changed content and discards a revoked membership", async () => {
    const changed = { ...view, my_wishlist: [{ title: "New wish" }] };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(full()).mockResolvedValueOnce(new Response(JSON.stringify({
      kind: "full", revision: "b".repeat(64), view: changed,
    }))).mockResolvedValueOnce(new Response(JSON.stringify({ kind: "missing" }))));
    const reader = createExchangeReader(api.viewSnapshot);
    await reader.read("a");
    expect((await reader.read("a", "force")).view).toEqual(changed);
    expect(await reader.read("a")).toEqual({ view: null, revision: null });
  });
  it("does not send a prior session's validator after cache clear", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(full()).mockResolvedValueOnce(full());
    vi.stubGlobal("fetch", fetchMock);
    const reader = createExchangeReader(api.viewSnapshot);
    await reader.read("a");
    reader.clear();
    await reader.read("a");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).p_revision).toBeNull();
  });
  it("rejects unchanged without a matching local snapshot and malformed responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(unchanged()).mockResolvedValueOnce(new Response("null")).mockResolvedValueOnce(full()).mockResolvedValueOnce(unchanged("b".repeat(64))));
    await expect(api.viewSnapshot("a")).rejects.toThrow("incomplete response");
    await expect(api.viewSnapshot("a")).rejects.toThrow("incomplete response");
    const first = await api.viewSnapshot("a");
    await expect(api.viewSnapshot("a", first)).rejects.toThrow("incomplete response");
  });
  it("supports a backend not yet migrated, but does not mask permission errors", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ code: "PGRST202", message: "Function not found" }), { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(view)))
      .mockResolvedValueOnce(new Response(JSON.stringify({ code: "42501", message: "Denied" }), { status: 403 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await api.viewSnapshot("a")).toEqual({ view, revision: null });
    expect(fetchMock.mock.calls[1][0]).toContain("/rpc/get_my_view");
    await expect(api.viewSnapshot("a")).rejects.toThrow("Denied");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

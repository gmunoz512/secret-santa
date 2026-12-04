import { describe, expect, it, vi } from "vitest";
import { reservePreviewBudget } from "../supabase/functions/_shared/preview";

const base = "https://project.example.com";
const key = "synthetic-service-key";
const signal = () => new AbortController().signal;

describe("preview admission budget", () => {
  it("reserves through a fixed server-side RPC and never follows redirects", async () => {
    const mock = vi.fn<typeof fetch>().mockResolvedValue(new Response("true"));
    const s = signal();
    expect(await reservePreviewBudget(base, key, s, mock)).toBe(true);
    expect(mock).toHaveBeenCalledExactlyOnceWith(base + "/rest/v1/rpc/reserve_preview_budget", {
      method: "POST", headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: "{}", redirect: "error", signal: s,
    });
  });

  it("fails closed for exhausted, malformed or unavailable budgets", async () => {
    for (const response of [new Response("false"), new Response("null"), new Response('"true"'), new Response("bad JSON"), new Response("true", { status: 503 })]) {
      const mock = vi.fn<typeof fetch>().mockResolvedValue(response);
      expect(await reservePreviewBudget(base, key, signal(), mock)).toBe(false);
    }
    const failed = vi.fn<typeof fetch>().mockRejectedValue(new Error("Network error"));
    expect(await reservePreviewBudget(base, key, signal(), failed)).toBe(false);
  });

  it("does not send any request without credentials or after cancellation", async () => {
    const mock = vi.fn<typeof fetch>();
    const controller = new AbortController();
    controller.abort();
    expect(await reservePreviewBudget(undefined, key, signal(), mock)).toBe(false);
    expect(await reservePreviewBudget(base, undefined, signal(), mock)).toBe(false);
    expect(await reservePreviewBudget(base, key, controller.signal, mock)).toBe(false);
    expect(mock).not.toHaveBeenCalled();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Group } from "../src/lib/groups";
import type { MyView } from "../src/lib/types";
import { PROMPT_RESHOW_MS, dismissPrompt, promptDismissKey, readPromptDismissedAt, wishlistPromptHref, wishlistPromptTargets } from "../src/lib/wishlistPrompt";

const now = new Date(2026, 11, 11, 9).getTime();
const TOKEN_A = "aaaaaaaaaaaaaaaaaaaaaa";
const TOKEN_B = "bbbbbbbbbbbbbbbbbbbbbb";

function group(token: string, o: { date?: string | null; wishes?: number; takesPart?: boolean; state?: Group["state"]; name?: string } = {}): Group {
  const wishes = Array.from({ length: o.wishes ?? 0 }, (_, i) => ({ id: String(i), title: "Socks", url: null, price: null, notes: null }));
  const view: MyView = {
    exchange: { name: o.name ?? "Family", budget: null, exchange_date: o.date === undefined ? "2026-12-19" : o.date, message: null, status: "open", organizer_name: null },
    me: { id: "me", name: "Me", email: null, is_organizer: false, takes_part: o.takesPart ?? true },
    participants: [{ id: "other", name: "Someone Else", is_organizer: true, takes_part: true, wish_count: 4 }],
    my_wishlist: wishes, exclusions: null, giftee: null, santa: null,
  };
  return { saved: { token, name: view.exchange.name, me: "Me", savedAt: 1 }, view: o.state && o.state !== "ok" ? null : view, state: o.state ?? "ok", unread: 0 };
}
const none = () => 0;

describe("wishlist prompt: who sees it", () => {
  it("shows for an exchange member with an empty list", () => {
    expect(wishlistPromptTargets([group(TOKEN_A)], { now, dismissedAt: none })).toEqual([{ token: TOKEN_A, name: "Family" }]);
  });
  it("never shows to someone with no exchanges", () => {
    expect(wishlistPromptTargets([], { now, dismissedAt: none })).toEqual([]);
  });
  it("hides once they have at least one wish in that exchange", () => {
    expect(wishlistPromptTargets([group(TOKEN_A, { wishes: 1 })], { now, dismissedAt: none })).toEqual([]);
  });
  it("only asks about the exchanges that are still empty", () => {
    const rows = [group(TOKEN_A, { wishes: 2 }), group(TOKEN_B, { name: "Work" })];
    expect(wishlistPromptTargets(rows, { now, dismissedAt: none })).toEqual([{ token: TOKEN_B, name: "Work" }]);
  });
  it("skips people sitting out, past exchanges and exchanges that didn't load", () => {
    const rows = [group(TOKEN_A, { takesPart: false }), group(TOKEN_B, { date: "2026-12-10" }), group("c".repeat(22), { state: "offline" }), group("d".repeat(22), { state: "gone" })];
    expect(wishlistPromptTargets(rows, { now, dismissedAt: none })).toEqual([]);
  });
  it("counts today and undated exchanges as upcoming", () => {
    const rows = [group(TOKEN_A, { date: "2026-12-11" }), group(TOKEN_B, { date: null })];
    expect(wishlistPromptTargets(rows, { now, dismissedAt: none }).map((t) => t.token)).toEqual([TOKEN_A, TOKEN_B]);
  });
  it("carries only the exchange name and token, never other people's data", () => {
    const [t] = wishlistPromptTargets([group(TOKEN_A)], { now, dismissedAt: none });
    expect(Object.keys(t).sort()).toEqual(["name", "token"]);
    expect(JSON.stringify(t)).not.toMatch(/Someone Else/);
  });
});

describe("wishlist prompt: Not now", () => {
  it("stays hidden for the re-show window, then returns if the list is still empty", () => {
    const rows = [group(TOKEN_A)];
    const at = now - 60_000;
    expect(wishlistPromptTargets(rows, { now, dismissedAt: () => at })).toEqual([]);
    expect(wishlistPromptTargets(rows, { now: at + PROMPT_RESHOW_MS - 1, dismissedAt: () => at })).toEqual([]);
    expect(wishlistPromptTargets(rows, { now: at + PROMPT_RESHOW_MS, dismissedAt: () => at }).length).toBe(1);
  });
  it("is remembered per exchange, so a newly joined exchange still prompts", () => {
    const rows = [group(TOKEN_A), group(TOKEN_B, { name: "Work" })];
    const dismissed = (t: string) => (t === TOKEN_A ? now - 1000 : 0);
    expect(wishlistPromptTargets(rows, { now, dismissedAt: dismissed })).toEqual([{ token: TOKEN_B, name: "Work" }]);
  });
});

describe("wishlist prompt: storage and link", () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("saves a dismissal per exchange without writing the raw token anywhere", () => {
    expect(readPromptDismissedAt(TOKEN_A)).toBe(0);
    dismissPrompt([TOKEN_A], 1234);
    expect(readPromptDismissedAt(TOKEN_A)).toBe(1234);
    expect(readPromptDismissedAt(TOKEN_B)).toBe(0);
    expect(promptDismissKey(TOKEN_A)).not.toContain(TOKEN_A);
    expect([...store.keys()].join()).not.toContain(TOKEN_A);
  });
  it("round-trips through the target filter", () => {
    dismissPrompt([TOKEN_A], now);
    expect(wishlistPromptTargets([group(TOKEN_A)], { now })).toEqual([]);
    expect(wishlistPromptTargets([group(TOKEN_A)], { now: now + PROMPT_RESHOW_MS + 1 }).length).toBe(1);
  });
  it("links straight to the add sheet on that exchange's list", () => {
    expect(wishlistPromptHref(TOKEN_A)).toBe(`/wishes?add=1#${TOKEN_A}`);
  });
  it("survives storage being unavailable", () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } });
    expect(readPromptDismissedAt(TOKEN_A)).toBe(0);
    expect(() => dismissPrompt([TOKEN_A], 1)).not.toThrow();
  });
});

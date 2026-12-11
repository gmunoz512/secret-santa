import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearAccountLinks, clearDeviceExchanges, clearGuestLinks, deviceKey, deviceSaved, forget, forgetAll, forgetOnDevice, listSaved, migrateAccountLinks, remember } from "../src/lib/saved";
import { carryDismissKey } from "../src/lib/wishTarget";

class Store {
  private data = new Map<string, string>();
  get length() { return this.data.size; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
  keys() { return [...this.data.keys()]; }
  values() { return [...this.data.values()]; }
}
let local: Store;
const A = { token: "Aa1_aaaaaaaaaaaaaaaaaaaaaaaaaaaa", name: "Office Santa", me: "Robin" };
const B = { token: "Bb2-bbbbbbbbbbbbbbbbbbbbbbbbbbbb", name: "Family", me: "Robin" };
/** Simulates closing and reopening the app: in-memory state is gone, storage stays. */
const reopen = () => clearGuestLinks({ keepDevice: true });

beforeEach(() => {
  local = new Store(); const session = new Store();
  vi.stubGlobal("localStorage", local); vi.stubGlobal("sessionStorage", session);
  vi.stubGlobal("window", { localStorage: local, sessionStorage: session, dispatchEvent: () => true });
  vi.stubGlobal("fetch", vi.fn(async () => new Response("false", { status: 200 })));
  clearGuestLinks();
});
afterEach(() => vi.unstubAllGlobals());

describe("exchanges remembered on this device", () => {
  it("survives a reload or reopening the app", () => {
    remember(A); reopen();
    expect(listSaved().map((s) => s.token)).toEqual([A.token]);
    expect(listSaved()[0].name).toBe("Office Santa");
  });
  it("stores one entry per exchange, keyed by a fingerprint rather than the token", () => {
    remember(A); remember(B);
    const keys = local.keys().filter((k) => k.startsWith("santaclo:device-exchange:"));
    expect(keys.sort()).toEqual([deviceKey(A.token), deviceKey(B.token)].sort());
    for (const k of keys) { expect(k).not.toContain(A.token); expect(k).not.toContain(B.token); }
  });
  it("keeps renames up to date", () => {
    remember(A); remember({ ...A, name: "Office Santa 2026" }); reopen();
    expect(deviceSaved()[0].name).toBe("Office Santa 2026");
  });
  it("survives the legacy-cache purge on startup", () => {
    remember(A); migrateAccountLinks(); clearAccountLinks(); reopen();
    expect(listSaved().map((s) => s.token)).toEqual([A.token]);
  });
  it("forgets one exchange on this device", () => {
    remember(A); remember(B); forgetOnDevice(A.token); reopen();
    expect(listSaved().map((s) => s.token)).toEqual([B.token]);
  });
  it("Remove exchange also forgets it on this device", async () => {
    remember(A); await forget(A.token); reopen();
    expect(listSaved()).toEqual([]);
  });
  it("Forget this device (Settings) forgets every exchange", () => {
    remember(A); remember(B); forgetAll(); reopen();
    expect(listSaved()).toEqual([]);
  });
  it("sign-out (clearGuestLinks without keepDevice) forgets them", () => {
    remember(A); clearGuestLinks(); reopen();
    expect(listSaved()).toEqual([]);
  });
  it("ignores tampered or malformed entries", () => {
    local.setItem("santaclo:device-exchange:zzz", JSON.stringify({ ...A, savedAt: 1 })); // key doesn't match token
    local.setItem(deviceKey("short"), JSON.stringify({ token: "short", name: "x", me: "y" }));
    local.setItem(deviceKey(B.token), "not json");
    expect(deviceSaved()).toEqual([]);
    clearDeviceExchanges();
    expect(local.keys().filter((k) => k.startsWith("santaclo:device-exchange:"))).toEqual([]);
  });
  it("still works in memory when storage throws (Safari private mode)", () => {
    vi.spyOn(local, "setItem").mockImplementation(() => { throw new Error("QuotaExceededError"); });
    remember(A);
    expect(listSaved().map((s) => s.token)).toEqual([A.token]);
  });
  it("carry-over dismissal key never contains the token", () => {
    expect(carryDismissKey(A.token)).not.toContain(A.token);
    expect(carryDismissKey(A.token)).not.toBe(carryDismissKey(B.token));
  });
});

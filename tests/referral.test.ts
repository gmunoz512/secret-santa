import { beforeEach, describe, expect, it, vi } from "vitest";
import { refFromSearch, visitorId } from "../src/lib/referral";

describe("referral ids", () => {
  beforeEach(() => { const store = new Map<string, string>(); vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }); });
  it("reads only a short public ref from ?r=", () => {
    expect(refFromSearch("?r=3fa9c01b7d")).toBe("3fa9c01b7d");
    expect(refFromSearch("?x=1&r=3fa9c01b7d")).toBe("3fa9c01b7d");
    expect(refFromSearch("")).toBeNull();
    expect(refFromSearch("?r=")).toBeNull();
    expect(refFromSearch("?r=AbCdEfGhIjKlMnOpQrStUvWx")).toBeNull(); // looks like a private token
    expect(refFromSearch("?r=../p/x")).toBeNull();
  });
  it("keeps one visitor id per browser", () => {
    const id = visitorId();
    expect(id).toMatch(/^[a-z0-9]{8,40}$/);
    expect(visitorId()).toBe(id);
  });
});

import { describe, expect, it } from "vitest";
import { defaultWishDestination, pickerOrder, unsharedItems, wishlistTarget } from "../src/lib/wishTarget";
import type { WishItem } from "../src/lib/types";

const item = (title: string, url: string | null = null): WishItem => ({ id: title, title, url, price: null, notes: null });

describe("wishlistTarget: adds land where Santa can see them", () => {
  it("opens the exchange list, not Personal, when the person is in one exchange", () => {
    expect(wishlistTarget(null, null, ["a"])).toEqual({ personal: false, token: "a" });
  });
  it("opens the first exchange when there are several and nothing is chosen", () => {
    expect(wishlistTarget(null, null, ["a", "b"])).toEqual({ personal: false, token: "a" });
  });
  it("honours a #token from the URL", () => {
    expect(wishlistTarget(null, "b", ["a", "b"])).toEqual({ personal: false, token: "b" });
  });
  it("honours the person's own tap over the URL", () => {
    expect(wishlistTarget("a", "b", ["a", "b"])).toEqual({ personal: false, token: "a" });
    expect(wishlistTarget("personal", "b", ["a", "b"])).toEqual({ personal: true });
  });
  it("opens Personal for an explicit #personal link", () => {
    expect(wishlistTarget(null, "personal", ["a"])).toEqual({ personal: true });
    expect(wishlistTarget("a", "personal", ["a"])).toEqual({ personal: false, token: "a" });
  });
  it("ignores stale tokens and falls back to an exchange", () => {
    expect(wishlistTarget("gone", "gone2", ["a"])).toEqual({ personal: false, token: "a" });
  });
  it("only uses Personal when the device has no exchange", () => {
    expect(wishlistTarget(null, null, [])).toEqual({ personal: true });
    expect(wishlistTarget("x", "y", [])).toEqual({ personal: true });
  });
});

describe("unsharedItems: private items Santa can't see yet", () => {
  it("lists personal items missing from the exchange list", () => {
    const personal = [item("Socks"), item("Kettle", "https://example.org/k")];
    expect(unsharedItems(personal, [item("Socks")]).map((w) => w.title)).toEqual(["Kettle"]);
  });
  it("is empty once everything is shared", () => {
    expect(unsharedItems([item("Socks")], [{ ...item("Socks"), id: "server-id" }])).toEqual([]);
  });
});

describe("pickerOrder", () => {
  it("puts exchange lists before the private Personal list", () => {
    expect(pickerOrder(["x", "y"]).map((r) => r.kind)).toEqual(["exchange", "exchange", "personal"]);
    expect(pickerOrder([]).map((r) => r.kind)).toEqual(["personal"]);
  });
});

describe("defaultWishDestination: Capo case", () => {
  it("defaults a guest participant's new item to the exchange list Santa sees", () => {
    expect(defaultWishDestination(true)).toBe("exchange");
  });
  it("keeps Personal when there is no exchange", () => {
    expect(defaultWishDestination(false)).toBe("personal");
  });
  it("existing unshared guest items are exactly what one-tap Share copies", () => {
    const personal = [item("Tools", "https://a.co/1"), item("Tools", "https://a.co/2"), item("Tools", "https://a.co/3"), item("Tools", "https://a.co/4")];
    expect(unsharedItems(personal, [])).toHaveLength(4);
    expect(unsharedItems(personal, personal)).toHaveLength(0);
  });
});

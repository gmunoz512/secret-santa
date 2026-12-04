import { describe, expect, it } from "vitest";
import { retailerSearches } from "../src/lib/gifts/retailers";
describe("retailer shopping searches", () => {
  it("builds five direct HTTPS store searches with the expected parameter", () => {
    const query = "coffee & tea / mugs";
    const entries = retailerSearches(query);
    expect(entries.map(e => e.id)).toEqual(["target","walmart","etsy","bestbuy","sephora"]);
    const expected = [["www.target.com","searchTerm"],["www.walmart.com","q"],["www.etsy.com","q"],["www.bestbuy.com","st"],["www.sephora.com","keyword"]];
    entries.forEach((entry,i) => {
      const url = new URL(entry.href);
      expect(url.protocol).toBe("https:");
      expect(url.hostname).toBe(expected[i][0]);
      expect(url.searchParams.get(expected[i][1])).toBe(query);
      expect([...url.searchParams.keys()]).toEqual([expected[i][1]]);
    });
  });
  it("rejects blank queries and bounds whitespace and length", () => {
    expect(retailerSearches("  ")).toEqual([]);
    const href=retailerSearches("  gift   ideas  ")[0].href;
    expect(new URL(href).searchParams.get("searchTerm")).toBe("gift ideas");
    expect(new URL(retailerSearches("a".repeat(500))[0].href).searchParams.get("searchTerm")).toHaveLength(120);
  });
  it("cannot redirect to a host from search input", () => {
    const url = new URL(retailerSearches("https://bad.example/?tag=x")[0].href);
    expect(url.hostname).toBe("www.target.com");
    expect(url.searchParams.has("tag")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { addedToProduct, mergeAdded, type AddedGift } from "../src/lib/gifts/added";
import { amazonCdnImage, checkGiftImage, parseAsin } from "../src/lib/gifts/amazon";
import { PRODUCTS } from "../src/lib/gifts/catalog";

const gift = (asin: string, extra: Partial<AddedGift> = {}): AddedGift => ({ asin, title: "Test gift", brand: "Brand", price: 30, category: "home", image_url: null, ...extra });

describe("parseAsin", () => {
  it("reads amazon.com product links and bare ASINs", () => {
    expect(parseAsin("B0DFVJ2YQW")).toBe("B0DFVJ2YQW");
    expect(parseAsin("https://www.amazon.com/Some-Thing/dp/B0DFVJ2YQW/ref=sr_1_1?tag=other-20")).toBe("B0DFVJ2YQW");
    expect(parseAsin("https://amazon.com/gp/product/0593139135")).toBe("0593139135");
    expect(parseAsin("https://www.amazon.com/gp/aw/d/B07XJ8C8F5?th=1")).toBe("B07XJ8C8F5");
  });
  it("refuses other sites, short links and words", () => {
    expect(parseAsin("https://www.amazon.evil.com/dp/B0DFVJ2YQW")).toBeNull();
    expect(parseAsin("https://amzn.to/3abc")).toBeNull();
    expect(parseAsin("https://example.com/dp/B0DFVJ2YQW")).toBeNull();
    expect(parseAsin("javascript:alert(1)")).toBeNull();
    expect(parseAsin("abcdefghij")).toBeNull();
  });
});

describe("checkGiftImage", () => {
  const asin = "B0DFVJ2YQW";
  it("blank means Amazon's official image", () => expect(checkGiftImage("  ", asin)).toEqual({ value: null }));
  it("accepts brand photos and the official ASIN image", () => {
    expect(checkGiftImage("https://cdn.brand.example.com/mug.jpg", asin).value).toBe("https://cdn.brand.example.com/mug.jpg");
    expect(checkGiftImage(amazonCdnImage(asin), asin).value).toBe(amazonCdnImage(asin));
  });
  it("rejects scraped /images/I/ photos with a clear message", () => {
    const r = checkGiftImage("https://m.media-amazon.com/" + "images/I/71abc.jpg", asin);
    expect(r.value).toBeNull();
    expect(r.error).toMatch(/scraped Amazon photo/);
  });
  it("rejects other Amazon image forms, another ASIN's image, and http", () => {
    expect(checkGiftImage("https://images-na.ssl-" + "images-amazon.com/x.jpg", asin).error).toBeTruthy();
    expect(checkGiftImage(amazonCdnImage("B000000000"), asin).error).toMatch(/different ASIN/);
    expect(checkGiftImage("http://brand.example.com/a.jpg", asin).error).toBeTruthy();
  });
});

describe("added gifts in the guide", () => {
  it("keeps the built-in catalog untouched and first, and skips duplicate ASINs", () => {
    const merged = mergeAdded(PRODUCTS, [gift(PRODUCTS[0].asin), gift("B0TEST0001"), gift("B0TEST0001")]);
    expect(merged.slice(0, PRODUCTS.length)).toEqual(PRODUCTS);
    expect(merged.map((p) => p.asin).slice(PRODUCTS.length)).toEqual(["B0TEST0001"]);
    expect(mergeAdded(PRODUCTS, [])).toBe(PRODUCTS);
  });
  it("uses a brand photo but not Amazon's own image as brandImage", () => {
    expect(addedToProduct(gift("B0TEST0001", { image_url: "https://brand.example.com/a.jpg" })).brandImage).toBe("https://brand.example.com/a.jpg");
    expect(addedToProduct(gift("B0TEST0001", { image_url: amazonCdnImage("B0TEST0001") })).brandImage).toBeUndefined();
    expect(addedToProduct(gift("B0TEST0001")).categories).toEqual(["home"]);
  });
});

describe("added gifts and the $25–50 front-loading", () => {
  it("an added $30 gift joins the $25–50 group at the front; a $10 one goes behind", async () => {
    const { frontLoad } = await import("../src/lib/gifts/filter");
    const merged = mergeAdded(PRODUCTS, [gift("B0TEST0030", { price: 30 }), gift("B0TEST0010", { price: 10 })]);
    const order = frontLoad(merged).map((p) => p.asin);
    const firstOutside = order.findIndex((a) => { const p = merged.find((x) => x.asin === a)!; return (p.price ?? 0) < 25 || (p.price ?? 0) > 50; });
    expect(order.indexOf("B0TEST0030")).toBeLessThan(firstOutside);
    expect(order.indexOf("B0TEST0010")).toBeGreaterThan(firstOutside);
    // built-in products keep their original relative order
    const builtIn = frontLoad(PRODUCTS).map((p) => p.asin);
    expect(order.filter((a) => !a.startsWith("B0TEST"))).toEqual(builtIn);
  });
});

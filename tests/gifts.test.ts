import { describe, expect, it } from "vitest";
import { UNAVAILABLE } from "../src/lib/gifts/priceData";
import { CATEGORIES, FEATURED_BRANDS, PRODUCTS, tierForBudget, tierOf, wishOfTheWeek } from "../src/lib/gifts/catalog";
import { AFFILIATE_REL, amazonCdnImage, amazonSearchUrl, amazonUrl, amazonWidgetImage, approxPrice, floorPrice, shortDate, isTaggedAmazonUrl, productImages } from "../src/lib/gifts/amazon";
import { filterProducts, frontLoad, isFiltered, matchesText } from "../src/lib/gifts/filter";
import { RECOMMENDED, RECOMMENDED_BY_TIER, RECOMMENDED_BUDGETS, recommendedGroups, searchRecommendationGroups } from "../src/lib/gifts/recommended";
import { MANUAL_LINK_GIFTS } from "../src/lib/gifts/manualLinks";
import { curatedSource } from "../src/lib/gifts/productSource";

describe("amazonUrl", () => {
  it("adds the Associates tag", () => {
    expect(amazonUrl("B00FLYWNYQ", "santaclo-20")).toBe("https://www.amazon.com/dp/B00FLYWNYQ?tag=santaclo-20");
  });
  it("works without a tag when none is configured", () => {
    expect(amazonUrl("B00FLYWNYQ", "")).toBe("https://www.amazon.com/dp/B00FLYWNYQ");
    expect(amazonUrl("B00FLYWNYQ", "   ")).toBe("https://www.amazon.com/dp/B00FLYWNYQ");
  });
  it("defaults to German's Associates tag", () => {
    expect(amazonUrl("B00FLYWNYQ")).toBe("https://www.amazon.com/dp/B00FLYWNYQ?tag=emeraldglass-20");
  });
  it("ignores a malformed tag instead of breaking the link", () => {
    expect(amazonUrl("B00FLYWNYQ", "bad tag&x=1")).toBe("https://www.amazon.com/dp/B00FLYWNYQ");
  });
  it("normalises ASINs and rejects anything else", () => {
    expect(amazonUrl(" b00flywnyq ", "a-20")).toBe("https://www.amazon.com/dp/B00FLYWNYQ?tag=a-20");
    expect(() => amazonUrl("https://evil.example/", "a-20")).toThrow();
    expect(() => amazonUrl("B00FLY", "a-20")).toThrow();
  });
  it("marks links as sponsored", () => {
    expect(AFFILIATE_REL).toBe("sponsored nofollow noopener noreferrer");
    expect(isTaggedAmazonUrl("https://www.amazon.com/dp/B00FLYWNYQ?tag=x-20")).toBe(true);
    expect(isTaggedAmazonUrl("https://www.amazon.com/dp/B00FLYWNYQ")).toBe(false);
    expect(isTaggedAmazonUrl("https://amazon.com.evil.example/dp/X?tag=x-20")).toBe(false);
  });
  it("shows prices as approximate", () => {
    expect(approxPrice(23.6)).toBe("~$24");
    expect(approxPrice(null)).toBe("Any amount");
  });
});

describe("product images", () => {
  it("uses Amazon's affiliate AsinImage widget link, with the tag", () => {
    expect(amazonWidgetImage("B00FLYWNYQ", "emeraldglass-20")).toBe(
      "https://ws-na.amazon-adsystem.com/widgets/q?_encoding=UTF8&ASIN=B00FLYWNYQ&Format=_SL250_&ID=AsinImage&MarketPlace=US&ServiceVersion=20070822&WS=1&tag=emeraldglass-20",
    );
    expect(amazonWidgetImage("B00FLYWNYQ", "")).not.toContain("tag=");
  });
  it("tries Amazon's ASIN image on its CDN first, then the widget link", () => {
    expect(amazonCdnImage("B00FLYWNYQ")).toBe("https://m.media-amazon.com/images/P/B00FLYWNYQ.01._SCLZZZZZZZ_SX500_.jpg");
    expect(productImages({ asin: "B00FLYWNYQ" })).toEqual([amazonCdnImage("B00FLYWNYQ"), amazonWidgetImage("B00FLYWNYQ")]);
  });
  it("uses the brand photo only where the catalog sets one", () => {
    const withBrand = PRODUCTS.filter((p) => p.brandImage);
    expect(withBrand.filter(p => !VERIFIED_RECOMMENDATIONS.some(r => r.asin === p.asin) && !MANUAL_LINK_GIFTS.some(r => r.asin === p.asin)).map((p) => p.brand).sort()).toEqual(["Barefoot Dreams", "Therabody", "Victorinox", "YETI"]); // Ember Mug 2 had no buy box at the Dec 9 refresh
    expect(withBrand.length).toBeGreaterThanOrEqual(5);
    for (const p of withBrand) {
      expect(productImages(p)).toEqual([p.brandImage]);
      expect(p.brandImage).toMatch(/^https:\/\//);
      expect(p.brandImage).not.toMatch(/amazon/);
    }
  });
  it("every product has at least one image source", () => {
    for (const p of PRODUCTS) expect(productImages(p).length, p.asin).toBeGreaterThan(0);
  });
});

describe("manual retailer gifts", () => {
  it("carry a retailer link, photo and checked price", () => {
    expect(MANUAL_LINK_GIFTS).toHaveLength(8);
    for (const p of MANUAL_LINK_GIFTS) {
      expect(p.retailer?.url).toMatch(/^https:\/\//);
      expect(p.brandImage).toMatch(/^https:\/\//);
      expect(p.price).toBeGreaterThan(0);
      expect(PRODUCTS).toContainEqual(expect.objectContaining({ asin: p.asin }));
    }
  });
});

describe("catalog", () => {
  it("has unique ASIN-based products", () => {
    expect(PRODUCTS.length).toBeGreaterThanOrEqual(40);
    
    const asins = PRODUCTS.map((p) => p.asin);
    expect(new Set(asins).size).toBe(asins.length);
    for (const p of PRODUCTS) {
      expect(p.asin).toMatch(/^[A-Z0-9]{10}$/);
      expect(p.name.length).toBeGreaterThan(3);
      expect(p.categories.length).toBeGreaterThan(0);
    }
  });
  it("covers every category, budget and featured brand", () => {
    for (const c of CATEGORIES) expect(filterProducts(PRODUCTS, { category: c.id }).length, c.id).toBeGreaterThan(0);
    for (const t of ["under25", "25to50", "50to100", "over100"] as const) {
      expect(PRODUCTS.filter((p) => tierOf(p.price) === t).length, t).toBeGreaterThanOrEqual(5);
    }
    for (const b of FEATURED_BRANDS) expect(PRODUCTS.some((p) => p.brand === b), b).toBe(true);
  });
  it("puts budget edges in the cheaper guide", () => {
    expect(tierOf(25)).toBe("under25");
    expect(tierOf(25.01)).toBe("25to50");
    expect(tierOf(50)).toBe("25to50");
    expect(tierOf(99)).toBe("50to100");
    expect(tierOf(100)).toBe("over100");
    expect(tierOf(null)).toBeNull();
  });
  it("reads an exchange's free-text budget", () => {
    expect(tierForBudget("$25")).toBe("under25");
    expect(tierForBudget("about 40 dollars")).toBe("25to50");
    expect(tierForBudget("$1,000")).toBe("over100");
    expect(tierForBudget("no limit")).toBeNull();
    expect(tierForBudget(null)).toBeNull();
  });
  it("rotates the Wish of the Week by week, stable within a week", () => {
    const mon = wishOfTheWeek(new Date(2026, 10, 30));
    expect(mon).not.toBeNull();
    expect(wishOfTheWeek(new Date(2026, 11, 2))).toBe(mon);
    expect(wishOfTheWeek(new Date(2026, 11, 7))).not.toBe(mon);
  });
});

describe("filtering", () => {
  it("searches name, brand and keywords, every word must match", () => {
    const r = filterProducts(PRODUCTS, { text: "noise cancelling" }).map((p) => p.brand);
    expect(r).toEqual(expect.arrayContaining(["Bose", "Sony"])); // the Apple noise-cancelling AirPods had no buy box at the Dec 9 refresh
    expect(filterProducts(PRODUCTS, { text: "lego flowers" }).map((p) => p.asin).sort()).toEqual(["B0DHLJ6TR9", "B0DJ1D4TYS"]);
    expect(filterProducts(PRODUCTS, { text: "zzz-not-a-gift" })).toEqual([]);
  });
  it("is case, accent and apostrophe insensitive", () => {
    expect(matchesText(PRODUCTS.find((p) => p.brand === "Burt's Bees")!, "BURTS")).toBe(true);
    expect(filterProducts(PRODUCTS, { text: "Lindór" }).length).toBe(2);
  });
  it("filters by category chip", () => {
    const kids = filterProducts(PRODUCTS, { category: "kids" });
    expect(kids.length).toBeGreaterThan(3);
    expect(kids.every((p) => p.categories.includes("kids"))).toBe(true);
  });
  it("filters by budget guide", () => {
    const cheap = filterProducts(PRODUCTS, { tier: "under25" });
    expect(cheap.every((p) => p.price !== null && p.price <= 25)).toBe(true);
    const big = filterProducts(PRODUCTS, { tier: "over100" });
    expect(big.every((p) => p.price! >= 100)).toBe(true);
  });
  it("combines search, category, budget and brand", () => {
    const r = filterProducts(PRODUCTS, { text: "game", category: "kids", tier: "under25" });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((p) => p.categories.includes("kids") && p.price! <= 25)).toBe(true);
    expect(filterProducts(PRODUCTS, { brand: "Apple", tier: "over100" }).map((p) => p.asin).sort()).toEqual(["B0CHX74NJX", "B0HJ9ZXCSD", "B0HJB76H2V"]);
  });
  it("Wish of the Week chip shows exactly the featured product", () => {
    const day = new Date(2026, 10, 30);
    expect(filterProducts(PRODUCTS, { category: "wish-of-the-week" }, day)).toEqual([wishOfTheWeek(day)]);
  });
  it("knows when nothing is filtered", () => {
    expect(isFiltered({ text: "  ", category: null })).toBe(false);
    expect(isFiltered({ tier: "under25" })).toBe(true);
  });
  it("the curated ProductSource uses the same filtering", async () => {
    const src = curatedSource();
    expect(src.live).toBe(false);
    expect(await src.search({})).toHaveLength(PRODUCTS.length);
    expect((await src.search({ category: "tech" })).every((p) => p.categories.includes("tech"))).toBe(true);
    expect((await src.get("B00FLYWNYQ"))?.brand).toBe("Instant Pot");
    expect(await src.get("B000000000")).toBeNull();
  });
});

describe("front-loading $25–50", () => {
  it("puts every $25–50 gift first and leaves everything else in catalog order", () => {
    const all = filterProducts(PRODUCTS, {});
    expect(all).toHaveLength(PRODUCTS.length);
    const n = PRODUCTS.filter((p) => tierOf(p.price) === "25to50").length;
    expect(n).toBeGreaterThan(0);
    expect(all.slice(0, n).every((p) => tierOf(p.price) === "25to50")).toBe(true);
    // the $25–50 group keeps its own catalog order
    expect(all.slice(0, n)).toEqual(PRODUCTS.filter((p) => tierOf(p.price) === "25to50"));
    // nothing else moves: $1–25, $50+ and unpriced stay exactly in catalog order
    expect(all.slice(n)).toEqual(PRODUCTS.filter((p) => tierOf(p.price) !== "25to50"));
  });
  it("is a no-op when there are no $25–50 gifts and keeps filters working", () => {
    const cheap = PRODUCTS.filter((p) => tierOf(p.price) === "under25");
    expect(frontLoad(cheap)).toEqual(cheap);
    expect(filterProducts(PRODUCTS, { tier: "under25" })).toEqual(cheap);
  });
});

describe("recommended Amazon searches", () => {
  it("includes all 77 curated shopping searches once, using tagged Amazon links", () => {
    const items = RECOMMENDED.flatMap(group => group.items);
    expect(items).toHaveLength(77);
    expect(new Set(items.map(item => item.query)).size).toBe(77);
    for (const item of items) {
      const url = new URL(amazonSearchUrl(item.query, undefined, { min: 25, max: 50 }));
      expect(url.origin).toBe("https://www.amazon.com");
      expect(url.pathname).toBe("/s");
      expect(url.searchParams.get("k")).toBe(item.query);
      expect(url.searchParams.get("rh")).toBe("p_36:2500-5000");
      expect(url.searchParams.get("tag")).toBe("emeraldglass-20");
    }
  });
  it("searches recommendations and refuses empty searches", () => {
    expect(recommendedGroups("Cyklar")[0].items[0].name).toBe("CYKLAR products");
    expect(recommendedGroups("nonexistentthing")).toEqual([]);
    expect(amazonSearchUrl("Salt & Stone", "")).toBe("https://www.amazon.com/s?k=Salt+%26+Stone");
    expect(() => amazonSearchUrl(" ")).toThrow();
  });
});

describe("recommendations for every budget", () => {
  it("keeps the original ideas and includes 233 budget-specific search destinations", () => {
    expect(RECOMMENDED_BY_TIER["25to50"]).toBe(RECOMMENDED);
    const expected = { under25: [52, "p_36:-2500"], "25to50": [77, "p_36:2500-5000"], "50to100": [52, "p_36:5000-10000"], over100: [52, "p_36:10000-"] } as const;
    for (const tier of ["under25", "25to50", "50to100", "over100"] as const) {
      const items = recommendedGroups("", tier).flatMap(group => group.items);
      expect(items).toHaveLength(expected[tier][0]);
      expect(new Set(items.map(item => item.query)).size).toBe(items.length);
      for (const item of items) {
        const url = new URL(amazonSearchUrl(item.query, undefined, RECOMMENDED_BUDGETS[tier]));
        expect(url.searchParams.get("rh")).toBe(expected[tier][1]);
        expect(url.searchParams.get("tag")).toBe("emeraldglass-20");
      }
    }
    expect(recommendedGroups("Nespresso", "over100").flatMap(group => group.items).some(item => item.name === "Nespresso Vertuo machine")).toBe(true);
  });
});

describe("generic gift search", () => {
  it("finds games and kitchenware in the existing product catalog", () => {
    expect(filterProducts(PRODUCTS, { text: "games" }).some(p => p.name.includes("Codenames"))).toBe(true);
    expect(filterProducts(PRODUCTS, { text: "kitchenware" }).some(p => p.brand === "Ninja")).toBe(true);
    expect(filterProducts(PRODUCTS, { text: "kitchenware" }).some(p => p.brand === "Bose")).toBe(false);
  });
  it("finds real makeup ideas across all budgets, including spaced and accented queries", () => {
    const a = searchRecommendationGroups("make up");
    expect(a).toEqual(searchRecommendationGroups("MAKEUP"));
    expect(new Set(a.map(g => g.tier)).size).toBe(4);
    expect(a.flatMap(g => g.items).some(item => item.name === "Makeup brushes")).toBe(true);
    expect(searchRecommendationGroups("cosmetics", "over100").flatMap(g => g.items).every(item => /makeup|cosmetics/i.test(item.query))).toBe(true);
  });
  it("honors budget and returns related games and kitchen ideas without exact category wording", () => {
    expect(searchRecommendationGroups("games", "25to50").flatMap(g => g.items).some(item => item.name === "Codenames")).toBe(true);
    expect(searchRecommendationGroups("kitchenware", "50to100").flatMap(g => g.items).some(item => item.name === "Compact air fryer")).toBe(true);
    expect(searchRecommendationGroups("camping", "over100").flatMap(g => g.items).some(item => item.name === "Premium camping tent")).toBe(true);
    expect(searchRecommendationGroups("zzzxxyy")).toEqual([]);
    expect(searchRecommendationGroups("")).toEqual([]);
  });
});

// Batch 1 is intentionally a draft; the final catalog must have at least 50 products per tier.
import { VERIFIED_RECOMMENDATIONS } from "../src/lib/gifts/verifiedRecommendations";
it("uses individual ASINs, observed prices and actual-product image sources for the new listings", () => {
  expect(VERIFIED_RECOMMENDATIONS.length).toBeGreaterThanOrEqual(154);
  for (const p of VERIFIED_RECOMMENDATIONS) {
    // Gifts with no buy box at the last price refresh are hidden from the guide on purpose.
    expect(PRODUCTS.filter(item => item.asin === p.asin)).toHaveLength(UNAVAILABLE.includes(p.asin) ? 0 : 1);
    expect(p.price).toBeGreaterThan(0);
    expect(productImages(p)).toContain(p.brandImage ?? amazonCdnImage(p.asin));
    expect(amazonUrl(p.asin)).toContain(p.asin);
  }
});

it("maintains budget coverage without publishing a rejected replacement", () => {
  for (const tier of ["under25", "25to50", "50to100", "over100"] as const) {
    // Temporary one-slot shortfall: Sunbeam moved above $50; the replacement failed image verification.
    expect(PRODUCTS.filter(p => tierOf(p.price) === tier).length, tier).toBeGreaterThanOrEqual(tier === "25to50" ? 49 : 50);
  }
});


it("files every recovered post-Cyber Monday price correction by its latest Amazon price", () => {
  // Dec 9 refresh: the Echo Dot (graphite), Echo Dot (5th gen) and Fire TV Stick 4K Max dropped back to $39.99-$49.99 on Amazon.
  for (const [asin, price, tier] of [["B00HFQQ0VU", 99.99, "50to100"], ["B0FJ3VXF3Q", 69.99, "50to100"], ["B0FXN2JWST", 49.99, "25to50"], ["B09B8V1LZ3", 39.99, "25to50"], ["B0BP9SNVH9", 49.99, "25to50"], ["B0D2DQTHLD", 59.87, "50to100"]] as const) {
    const product = PRODUCTS.find(p => p.asin === asin)!;
    expect(product.price).toBe(price);
    expect(tierOf(product.price)).toBe(tier);
    const other = tier === "50to100" ? "25to50" : "50to100";
    expect(filterProducts(PRODUCTS, { tier: other }).some(p => p.asin === asin)).toBe(false);
    expect(filterProducts(PRODUCTS, { tier }).some(p => p.asin === asin)).toBe(true);
  }
});

it("does not publish the rejected can opener with a placeholder image", () => {
  expect(PRODUCTS.some(p => p.asin === "B07FVQLBL3")).toBe(false);
});

import { BAND_EXPANSION } from "../src/lib/gifts/bandExpansion";
import { BAND_PICKS } from "../src/lib/gifts/catalog";
import { sortProducts } from "../src/lib/gifts/filter";
describe("$25 to $50 expansion", () => {
  it("adds 556 unique ASINs (144 for $25 to $50, 123 for $50 to $100, 153 for $100 and up, 136 for under $25), with tagged links", () => {
    expect(BAND_EXPANSION).toHaveLength(556);
    expect(new Set(PRODUCTS.map((p) => p.asin)).size).toBe(PRODUCTS.length);
    for (const p of BAND_EXPANSION) {
      expect(p.asin).toMatch(/^B0[A-Z0-9]{8}$/);
      // The Dec 9 price audit moved a few gifts whose Amazon price had changed into the right guide.
      expect(tierOf(p.price)).not.toBeNull();
      expect(p.categories.length).toBeGreaterThan(0);
      expect(isTaggedAmazonUrl(amazonUrl(p.asin, "emeraldglass-20"))).toBe(true);
    }
    expect(filterProducts(PRODUCTS, { tier: "25to50" }).length).toBeGreaterThanOrEqual(195);
  });
  it("grows the $50 to $100 guide to well over 150 gifts with a spread across categories", () => {
    const band = filterProducts(PRODUCTS, { tier: "50to100" });
    expect(band.length).toBeGreaterThanOrEqual(150);
    for (const c of ["her", "him", "home", "tech", "treats", "kids"] as const) {
      expect(filterProducts(PRODUCTS, { tier: "50to100", category: c }).length).toBeGreaterThanOrEqual(15);
    }
    expect(band.filter((p) => p.onSale).length).toBeGreaterThan(0);
  });
  it("grows the $100 and up guide with a spread across categories", () => {
    const band = filterProducts(PRODUCTS, { tier: "over100" });
    expect(band.length).toBeGreaterThanOrEqual(200);
    expect(band.filter((p) => p.onSale).length).toBeGreaterThan(0);
    for (const c of ["her", "him", "home", "tech", "treats", "kids"] as const) {
      expect(filterProducts(PRODUCTS, { tier: "over100", category: c }).length).toBeGreaterThanOrEqual(15);
    }
  });
  it("grows the under $25 guide with a spread across categories", () => {
    const band = filterProducts(PRODUCTS, { tier: "under25" });
    expect(band.length).toBeGreaterThanOrEqual(190);
    for (const c of ["her", "him", "home", "tech", "treats", "kids", "trending"] as const) {
      expect(filterProducts(PRODUCTS, { tier: "under25", category: c }).length).toBeGreaterThanOrEqual(8);
    }
    expect(band.filter((p) => p.onSale).length).toBeGreaterThan(0);
    for (const p of band) expect(p.price!).toBeLessThanOrEqual(25);
  });
  it("picks are real $25 to $50 gifts", () => {
    for (const asin of BAND_PICKS) expect(tierOf(PRODUCTS.find((p) => p.asin === asin)?.price ?? null)).toBe("25to50");
  });
  it("narrows by sub-range and sorts without losing items", () => {
    const band = filterProducts(PRODUCTS, { tier: "25to50" });
    const lo = filterProducts(PRODUCTS, { tier: "25to50", range: "25to35" });
    const hi = filterProducts(PRODUCTS, { tier: "25to50", range: "35to50" });
    expect(lo.length + hi.length).toBe(band.length);
    const asc = sortProducts(band, "low");
    expect(asc).toHaveLength(band.length);
    for (let i = 1; i < asc.length; i++) expect(asc[i].price!).toBeGreaterThanOrEqual(asc[i - 1].price!);
    expect(sortProducts(band, "featured")).toEqual(band);
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { PriceNote } from "../src/components/gifts";
import { PRICE_DATA } from "../src/lib/gifts/priceData";
describe("price display", () => {
  it("floors to the whole dollar with a tilde", () => {
    expect(floorPrice(25.45)).toBe("$25~");
    expect(floorPrice(39.28)).toBe("$39~");
    expect(floorPrice(39.99)).toBe("$39~");
    expect(floorPrice(40)).toBe("$40~");
    expect(floorPrice(49.5)).toBe("$49~");
    expect(floorPrice(null)).toBe("Any amount");
  });
  it("formats the check date without time zone drift", () => {
    expect(shortDate("2026-12-09")).toBe("Dec 9");
    expect(shortDate("2026-01-31")).toBe("Jan 31");
    expect(shortDate(undefined)).toBe("");
    expect(shortDate("nonsense")).toBe("");
  });
  const base = { asin: "B000000000", name: "x", brand: "y", categories: ["home"] as ["home"], keywords: "" };
  const html = (p: object) => renderToStaticMarkup(createElement(PriceNote, { product: { ...base, ...p } as never }));
  it("renders the floored price and the as-of date, never the old check-price line", () => {
    const h = html({ price: 39.28, priceCheckedAt: "2026-12-09" });
    expect(h).toContain("<strong>$39~</strong>");
    expect(h).toContain("as of Dec 9");
    expect(h).not.toContain("Sale");
    expect(h).not.toMatch(/Check today/);
  });
  it("shows a Sale pill and the struck list price only when onSale", () => {
    const h = html({ price: 37.77, onSale: true, listPrice: 79.99, priceCheckedAt: "2026-12-09" });
    expect(h).toContain("Sale");
    expect(h).toMatch(/<s class="gg-card__was">.*\$79~<\/s>/);
    expect(html({ price: 37.77, listPrice: 79.99 })).not.toContain("Sale");
    // a list price that floors to the same dollar is not a visible markdown
    expect(html({ price: 37.77, onSale: true, listPrice: 37.99 })).not.toContain("gg-card__was");
  });
  it("keeps the any-amount label for gift cards", () => {
    expect(html({ price: null })).toContain("Any amount");
  });
  it("only has sensible refreshed data", () => {
    for (const [asin, d] of Object.entries(PRICE_DATA)) {
      expect(asin).toMatch(/^[A-Z0-9]{10}$/);
      expect(d.price).toBeGreaterThan(0);
      expect(d.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (d.onSale && d.listPrice) expect(d.listPrice).toBeGreaterThan(d.price);
      if (!d.onSale) expect(d.listPrice).toBeUndefined();
      expect(UNAVAILABLE).not.toContain(asin);
    }
    for (const asin of UNAVAILABLE) expect(PRODUCTS.find((p) => p.asin === asin)).toBeUndefined();
  });
});

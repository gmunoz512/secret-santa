import { PRICE_DATA, UNAVAILABLE } from "./priceData";
import { BAND_EXPANSION } from "./bandExpansion";
import { VERIFIED_RECOMMENDATIONS } from "./verifiedRecommendations";
import { MANUAL_LINK_GIFTS } from "./manualLinks";

// The hand-picked Amazon gift catalog behind the Gift Guide (/gifts).
//
// Every product is a real Amazon.com listing, checked by ASIN on 30 Nov 2026.
// Prices are approximate (what the listing showed when it was picked) and are
// always shown with "~" and "price may change".
// Photos: Amazon's affiliate image links for the ASIN, hotlinked, never copied
// (see productImages() in amazon.ts). Where Amazon's image for an ASIN is
// missing or wrong, `brandImage` points at the brand's own product photo
// (checked 30 Nov 2026), also hotlinked.
// When Amazon's Creators API / PA-API is connected, a live ProductSource
// replaces this list (see productSource.ts) and prices come from Amazon.

export type CategoryId =
  | "trending"
  | "new"
  | "wish-of-the-week"
  | "stocking"
  | "her"
  | "him"
  | "kids"
  | "home"
  | "tech"
  | "treats";

export type TierId = "under25" | "25to50" | "50to100" | "over100";

export type Product = {
  asin: string;
  name: string;
  brand: string;
  /** Approximate US price in dollars; null when the buyer picks the amount. */
  price: number | null;
  categories: Exclude<CategoryId, "wish-of-the-week">[];
  /** Extra search words (what it is, who it's for). */
  keywords: string;
  /** Set by the price refresh: Amazon is showing a discount (its struck-through list price, or a deal badge). */
  onSale?: boolean;
  /** Amazon's struck-through list price; only present when onSale. */
  listPrice?: number;
  /** Date (YYYY-MM-DD) the price was last read from Amazon. */
  priceCheckedAt?: string;
  /** One line used when the product is the Wish of the Week. */
  pitch?: string;
  /** The brand's official product photo, used when Amazon's image for this ASIN doesn't work. */
  brandImage?: string;
  /** Non-Amazon retailer gift: buy link and store name. `asin` is then a stable catalog id, not an ASIN. */
  retailer?: { name: string; url: string };
};

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "trending", label: "Trending Gifts" },
  { id: "new", label: "New Arrivals" },
  { id: "wish-of-the-week", label: "Wish of the Week" },
  { id: "stocking", label: "Stocking Stuffers" },
  { id: "her", label: "For Her" },
  { id: "him", label: "For Him" },
  { id: "kids", label: "Kids" },
  { id: "home", label: "Home & Kitchen" },
  { id: "tech", label: "Tech" },
  { id: "treats", label: "Treats & Game Night" },
];

export const GUIDES: { id: TierId; label: string; image: string; blurb: string }[] = [
  { id: "under25", label: "$25 & Under", image: "/img/guide-under25.webp", blurb: "Small, useful, a little personal" },
  { id: "25to50", label: "$25 to $50", image: "/img/guide-25to50.webp", blurb: "The office-exchange sweet spot" },
  { id: "50to100", label: "$50 to $100", image: "/img/guide-50to100.webp", blurb: "Something they'd love but wouldn't buy" },
  { id: "over100", label: "$100 & Over", image: "/img/guide-over100.webp", blurb: "Go big for the people closest to you" },
];

/** Which budget guide a price falls in. Edges belong to the cheaper guide ($25 is "$25 & Under"). */
export function tierOf(price: number | null): TierId | null {
  if (price === null) return null;
  if (price <= 25) return "under25";
  if (price <= 50) return "25to50";
  if (price < 100) return "50to100";
  return "over100";
}

const BASE_PRODUCTS: Product[] = [
  // Tech
  { asin: "B0D1XD1ZV3", name: "AirPods Pro 2 with noise cancellation", brand: "Apple", price: 249, categories: ["tech", "trending"], keywords: "earbuds headphones wireless music noise cancelling", pitch: "The upgrade everyone mentions and nobody buys for themselves." },
  { asin: "B0DGHMNQ5Z", name: "AirPods 4", brand: "Apple", price: 129, categories: ["tech", "new"], keywords: "earbuds headphones wireless music" },
  { asin: "B0D54JZTHY", name: "AirTag, 4 pack", brand: "Apple", price: 95, categories: ["tech", "new"], keywords: "tracker keys luggage travel" },
  { asin: "B0CCZ26B5V", name: "QuietComfort noise cancelling headphones", brand: "Bose", price: 349, categories: ["tech", "him"], keywords: "headphones over-ear wireless travel music" },
  { asin: "B09XS7JWHH", name: "WH-1000XM5 noise cancelling headphones", brand: "Sony", price: 399, categories: ["tech"], keywords: "headphones over-ear wireless travel music" },
  { asin: "B09GJVTRNZ", name: "Flip 6 portable waterproof speaker", brand: "JBL", price: 90, categories: ["tech", "him"], keywords: "bluetooth speaker music outdoors" },
  { asin: "B0CFPJYX7P", name: "Kindle Paperwhite (16 GB, 2024)", brand: "Amazon Kindle", price: 199.99, categories: ["tech", "her", "new"], keywords: "ereader books reading" },
  { asin: "B0CNV9F72P", name: "Kindle (16 GB, 2024)", brand: "Amazon Kindle", price: 110, categories: ["tech", "new"], keywords: "ereader books reading" },
  { asin: "B09B8V1LZ3", name: "Echo Dot (5th gen) smart speaker", brand: "Amazon Echo", price: 79.99, categories: ["tech", "home"], keywords: "alexa smart speaker music" },
  { asin: "B0BP9SNVH9", name: "Fire TV Stick 4K Max", brand: "Amazon Fire TV", price: 84.99, categories: ["tech"], keywords: "streaming tv movies" },
  { asin: "B0BWP15J1P", name: "Instax Mini 12 instant camera, Blossom Pink", brand: "Fujifilm Instax", price: 80, categories: ["tech", "her", "kids"], keywords: "camera instant photos polaroid" },
  { asin: "B00EB4ADQW", name: "Instax Mini film, twin pack (20 photos)", brand: "Fujifilm Instax", price: 18.17, categories: ["stocking"], keywords: "camera film instant photos" },
  { asin: "B07NQRM6ML", name: "Ember Mug 2, temperature control smart mug (10 oz)", brand: "Ember", price: 130, categories: ["tech", "home"], keywords: "coffee tea mug heated", brandImage: "https://ember.com/cdn/shop/files/Ember_Ortho_F_Black.png?v=1788104822&width=600" },
  { asin: "B0DV7JN7ZD", name: "Theragun Mini (3rd gen) massage gun", brand: "Therabody", price: 155, categories: ["tech", "new", "him"], keywords: "massage recovery fitness wellness", brandImage: "https://www.therabody.com/cdn/shop/files/Mini-Gen-3-Black-PLP-Thumbnail-1.png?v=1741752124&width=600" },
  { asin: "B06ZXWVZ3X", name: "Rocketbook Core reusable smart notebook, Executive", brand: "Rocketbook", price: 25.99, categories: ["tech", "him"], keywords: "notebook reusable office" },

  // Home & kitchen
  { asin: "B00FLYWNYQ", name: "Instant Pot Duo 7-in-1 pressure cooker (6 qt)", brand: "Instant Pot", price: 60, categories: ["home", "trending"], keywords: "kitchen cooking pressure cooker" },
  { asin: "B07FDJMC9Q", name: "Ninja Air Fryer AF101 (4 qt)", brand: "Ninja", price: 80, categories: ["home", "trending"], keywords: "kitchen cooking air fryer" },
  { asin: "B00006JSUA", name: "Lodge cast iron skillet (10.25 in)", brand: "Lodge", price: 20, categories: ["home", "him"], keywords: "kitchen cooking pan cast iron" },
  { asin: "B005ABX0NS", name: "CozyChic throw blanket, Cream", brand: "Barefoot Dreams", price: 125, categories: ["home", "her"], keywords: "blanket throw cozy soft", brandImage: "https://cdn.shopify.com/s/files/1/0270/6977/5965/files/B503_Cream_1_W.jpg?v=1752173628&width=600" },
  { asin: "B0F3DPXQP1", name: "Balsam & Cedar large jar candle (22 oz)", brand: "Yankee Candle", price: 25, categories: ["home", "her", "new"], keywords: "candle scented christmas pine" },
  { asin: "B08HW1L75J", name: "LEGO Botanicals Flower Bouquet (10280)", brand: "LEGO", price: 60, categories: ["home", "her", "trending"], keywords: "lego flowers building adults", pitch: "Flowers that never wilt, and two relaxing evenings of building." },

  // Drinkware & everyday carry
  { asin: "B085DTZQNZ", name: "FreeSip insulated water bottle (24 oz)", brand: "Owala", price: 29.97, categories: ["her", "kids", "trending"], keywords: "water bottle insulated" },
  { asin: "B073WJMKHN", name: "Rambler tumbler with MagSlider lid (20 oz)", brand: "YETI", price: 35, categories: ["him"], keywords: "tumbler coffee travel mug", brandImage: "https://cdn.shopify.com/s/files/1/0236/0328/2000/products/Drinkware_Tumbler_20oz_Black_Studio_PrimaryB.png?v=1690516364&width=600" },
  { asin: "B002G9UDYG", name: "Knit cuffed beanie (A18)", brand: "Carhartt", price: 20, categories: ["him", "stocking", "trending"], keywords: "hat beanie winter" },
  { asin: "B00004YVB2", name: "Classic SD Swiss Army pocket knife", brand: "Victorinox", price: 23, categories: ["him", "stocking"], keywords: "pocket knife tool keychain", brandImage: "https://imageengine.victorinox.com/transform/d391e6ed-e58b-4081-896e-046d554293a4/SAK_0-6223_S1?imgeng=/w_600" },
  { asin: "B006QF3TW4", name: "LifeStraw personal water filter", brand: "LifeStraw", price: 15, categories: ["him", "stocking"], keywords: "camping hiking outdoors travel" },
  { asin: "8883701127", name: "Classic notebook, large, ruled, hard cover", brand: "Moleskine", price: 22, categories: ["her", "stocking"], keywords: "notebook journal writing" },

  // Beauty & self-care
  { asin: "B07XXPHQZK", name: "Lip Sleeping Mask", brand: "LANEIGE", price: 24, categories: ["her", "stocking", "trending"], keywords: "lip balm beauty skincare" },
  { asin: "B00VK5SG46", name: "Classics gift set, 6 products in a tin", brand: "Burt's Bees", price: 18, categories: ["her", "stocking"], keywords: "lip balm hand cream beauty gift set" },
  { asin: "B08MC67CSY", name: "Timeless Minis travel-size gift set", brand: "Burt's Bees", price: 14, categories: ["stocking"], keywords: "lip balm beauty travel gift set" },

  // Books
  { asin: "0735211299", name: "Atomic Habits by James Clear (hardcover)", brand: "Books", price: 18, categories: ["him", "her", "stocking"], keywords: "book reading self improvement" },
  { asin: "0399226907", name: "The Very Hungry Caterpillar by Eric Carle (board book)", brand: "Books", price: 7, categories: ["kids", "stocking"], keywords: "book baby toddler reading" },

  // Kids
  { asin: "B000CBSNKQ", name: "Magna-Tiles Classic 32-piece set", brand: "Magna-Tiles", price: 49.99, categories: ["kids", "trending"], keywords: "toy building magnetic tiles" },
  { asin: "B00NHQFA1I", name: "LEGO Classic Medium Creative Brick Box (10696)", brand: "LEGO", price: 21, categories: ["kids"], keywords: "lego toy building bricks" },
  { asin: "B00008BFZH", name: "Snap Circuits Jr. SC-100 electronics kit", brand: "Snap Circuits", price: 32.99, categories: ["kids"], keywords: "stem science electronics toy" },
  { asin: "B00CI6J5JQ", name: "Inspiration Art Case, 140 pieces", brand: "Crayola", price: 25, categories: ["kids"], keywords: "art crayons markers drawing" },
  { asin: "B00JM5GW10", name: "Play-Doh modeling compound, 10 pack", brand: "Play-Doh", price: 10, categories: ["kids", "stocking"], keywords: "toy clay toddler" },

  // Treats & game night
  { asin: "B014Q1XX9S", name: "Codenames party game", brand: "Czech Games", price: 20, categories: ["treats", "trending"], keywords: "board game party word game" },
  { asin: "B010TQY7A8", name: "Exploding Kittens card game", brand: "Exploding Kittens", price: 20, categories: ["treats", "kids", "stocking"], keywords: "card game party family" },
  { asin: "B004S8F7QM", name: "Cards Against Humanity", brand: "Cards Against Humanity", price: 29, categories: ["treats"], keywords: "card game party adults" },
  { asin: "B00004TZY8", name: "UNO card game", brand: "Mattel Games", price: 7, categories: ["treats", "kids", "stocking"], keywords: "card game family classic" },
  { asin: "B015OBXFMO", name: "LINDOR assorted chocolate truffles (21.2 oz)", brand: "Lindt", price: 22, categories: ["treats", "stocking"], keywords: "chocolate candy sweets" },
  { asin: "B06WVJG2SR", name: "Premium assorted chocolate squares (4.85 oz)", brand: "Ghirardelli", price: 8, categories: ["treats", "stocking"], keywords: "chocolate candy sweets" },
  { asin: "B0091JKW4A", name: "Amazon.com gift card in a holiday gift box", brand: "Amazon", price: null, categories: ["treats"], keywords: "gift card voucher any amount" },
  ...VERIFIED_RECOMMENDATIONS,
  ...BAND_EXPANSION,
  ...MANUAL_LINK_GIFTS,
];

/**
 * The catalog the app uses: the hand-written entries above with Amazon's latest checked price
 * (and sale flag) laid over them, minus anything with no buy box at the last check.
 */
const OFF = new Set(UNAVAILABLE);
export const PRODUCTS: Product[] = BASE_PRODUCTS.filter((p) => !OFF.has(p.asin)).map((p) => {
  const d = PRICE_DATA[p.asin];
  if (!d || p.price === null) return p;
  return { ...p, price: d.price, ...(d.onSale ? { onSale: true, listPrice: d.listPrice } : {}), priceCheckedAt: d.checkedAt };
});

/** "Santaclo picks": the row of favorites shown at the top of the $25 to $50 guide, in display order. */
export const BAND_PICKS = ["B0DHLJ6TR9", "B085DTZQNZ", "B0C29CL98P", "B0CTNTGZKR", "B013XKHA4M", "B0BZSCS613", "B073WJMKHN", "B004S8F7QM"];

/** Products that take turns as Wish of the Week (one per ISO week). */
// Both earlier picks (LEGO Botanicals Flower Bouquet 10280, AirPods Pro 2) had no buy box at the Dec 9 refresh.
const WISH_OF_THE_WEEK = ["B0DHLJ6TR9", "B0CTNTGZKR"];

/** The product featured this week; rotates through the shortlist by week number. */
export function wishOfTheWeek(date: Date = new Date(), products: Product[] = PRODUCTS): Product | null {
  const shortlist = WISH_OF_THE_WEEK.map((a) => products.find((p) => p.asin === a)).filter((p): p is Product => !!p);
  if (!shortlist.length) return null;
  const week = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000 + 3) / 7);
  return shortlist[week % shortlist.length];
}

/** Brands shown in the "Shop by Brand" row, in display order. */
export const FEATURED_BRANDS = ["Apple", "LEGO", "YETI", "Amazon Kindle", "Lindt", "Burt's Bees", "Fujifilm Instax", "Bose", "Crayola", "Instant Pot", "Carhartt"];

/** The budget guide for an exchange's free-text budget ("$25", "25 USD", "$30-50"); null if there's no number. */
export function tierForBudget(budget: string | null | undefined): TierId | null {
  const m = budget?.replace(/,/g, "").match(/\d+(\.\d+)?/);
  return m ? tierOf(Number(m[0])) : null;
}

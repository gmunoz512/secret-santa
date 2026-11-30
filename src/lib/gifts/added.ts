// Gifts German adds from the admin page (stored in Supabase, read by everyone via
// the guide_gifts RPC). They join the hand-picked catalog in the public guide;
// the built-in products are never changed or reordered by them.
import { isOfficialAmazonImage } from "./amazon";
import type { Product } from "./catalog";

/** Categories an added gift can be filed under (every guide category except the Wish of the Week). */
export const ADDED_CATEGORIES = ["trending", "new", "stocking", "her", "him", "kids", "home", "tech", "treats"] as const;
export type AddedCategory = (typeof ADDED_CATEGORIES)[number];

export type AddedGift = {
  id?: string;
  asin: string;
  title: string;
  brand: string | null;
  price: number;
  category: AddedCategory;
  image_url: string | null;
  updated_at?: string;
};

/** An added gift as a guide Product. A brand photo becomes brandImage; Amazon's own image form needs nothing extra. */
export function addedToProduct(g: AddedGift): Product {
  const brandImage = g.image_url && !isOfficialAmazonImage(g.image_url) ? g.image_url : undefined;
  return {
    asin: g.asin,
    name: g.title,
    brand: g.brand ?? "",
    price: Number(g.price),
    categories: [g.category],
    keywords: `${g.title} ${g.brand ?? ""} ${g.category}`.toLowerCase(),
    ...(brandImage ? { brandImage } : {}),
  };
}

/** Built-in catalog first (untouched), then added gifts whose ASIN isn't already in it. */
export function mergeAdded(builtIn: Product[], added: AddedGift[]): Product[] {
  const have = new Set(builtIn.map((p) => p.asin));
  const extra: Product[] = [];
  for (const g of added) {
    if (have.has(g.asin)) continue;
    have.add(g.asin);
    extra.push(addedToProduct(g));
  }
  return extra.length ? [...builtIn, ...extra] : builtIn;
}

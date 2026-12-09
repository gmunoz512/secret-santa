import { matchesGiftSearch } from "./search";
import { tierOf, wishOfTheWeek, type CategoryId, type Product, type TierId } from "./catalog";

export type GiftQuery = {
  text?: string;
  category?: CategoryId | null;
  tier?: TierId | null;
  brand?: string | null;
  /** A narrower slice of the $25 to $50 guide. Uses the internal price estimate only; no price is shown. */
  range?: SubRangeId | null;
};

/** Narrower slices of the $25 to $50 guide (edges belong to the cheaper slice, like the tiers). */
export const SUB_RANGES = [
  { id: "25to35", label: "$25 to $35", min: 25, max: 35 },
  { id: "35to50", label: "$35 to $50", min: 35, max: 50 },
] as const;
export type SubRangeId = (typeof SUB_RANGES)[number]["id"];
export const isSubRange = (v: string | null): v is SubRangeId => SUB_RANGES.some((r) => r.id === v);

/** Sort orders for the results grid. "featured" keeps the curated catalog order. */
export const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "low", label: "Price: low to high" },
  { id: "high", label: "Price: high to low" },
  { id: "az", label: "Name: A to Z" },
] as const;
export type SortId = (typeof SORTS)[number]["id"];
export const isSort = (v: string | null): v is SortId => SORTS.some((s) => s.id === v);

/** A sorted copy; gifts without a fixed price (gift cards) always go last when sorting by price. */
export function sortProducts(products: Product[], sort: SortId): Product[] {
  if (sort === "featured") return products;
  const list = [...products];
  if (sort === "az") return list.sort((a, b) => a.name.localeCompare(b.name));
  const dir = sort === "low" ? 1 : -1;
  return list.sort((a, b) => {
    if (a.price === null) return b.price === null ? 0 : 1;
    if (b.price === null) return -1;
    return (a.price - b.price) * dir;
  });
}

/** Search by name, brand, keywords and common category terms. */
export function matchesText(p: Product, text: string): boolean {
  return matchesGiftSearch(text, `${p.name} ${p.brand} ${p.keywords}`);
}

/** The tier shown first (German's call: the office-exchange sweet spot). */
const FRONT_TIER: TierId = "25to50";

/**
 * $25–50 gifts first; everything else keeps its catalog order behind them.
 * A stable partition, so nothing else moves relative to each other.
 */
export function frontLoad(products: Product[]): Product[] {
  const front = products.filter((p) => tierOf(p.price) === FRONT_TIER);
  return [...front, ...products.filter((p) => tierOf(p.price) !== FRONT_TIER)];
}

/** Search + category chip + budget guide + brand, all combined with AND; $25–50 first. */
export function filterProducts(products: Product[], q: GiftQuery, today: Date = new Date()): Product[] {
  const featured = q.category === "wish-of-the-week" ? wishOfTheWeek(today, products) : null;
  return frontLoad(products.filter((p) => {
    if (q.category === "wish-of-the-week") {
      if (p !== featured) return false;
    } else if (q.category && !p.categories.includes(q.category)) return false;
    if (q.tier && tierOf(p.price) !== q.tier) return false;
    if (q.brand && p.brand !== q.brand) return false;
    if (q.range) {
      const r = SUB_RANGES.find((x) => x.id === q.range);
      if (r && (p.price === null || p.price <= r.min || p.price > r.max)) return false;
    }
    return matchesText(p, q.text ?? "");
  }));
}

export const isFiltered = (q: GiftQuery) => !!(q.text?.trim() || q.category || q.tier || q.brand || q.range);

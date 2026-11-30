import { tierOf, wishOfTheWeek, type CategoryId, type Product, type TierId } from "./catalog";

export type GiftQuery = {
  text?: string;
  category?: CategoryId | null;
  tier?: TierId | null;
  brand?: string | null;
};

const fold = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Every word typed must appear somewhere in the name, brand or keywords. */
export function matchesText(p: Product, text: string): boolean {
  const words = fold(text).split(/[^a-z0-9$]+/).filter(Boolean);
  if (!words.length) return true;
  const hay = fold(`${p.name} ${p.brand} ${p.keywords}`).replace(/['’]/g, "");
  return words.every((w) => hay.includes(w.replace(/['’]/g, "")));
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
    return matchesText(p, q.text ?? "");
  }));
}

export const isFiltered = (q: GiftQuery) => !!(q.text?.trim() || q.category || q.tier || q.brand);

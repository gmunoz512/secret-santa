// Where Gift Guide products come from. The page only talks to a ProductSource,
// so switching from the hand-picked catalog to Amazon's live data is one change
// in getProductSource().
//
// Plugging in Amazon's Creators API / Product Advertising API later:
// 1. Keep the access keys server-side: add them as Supabase edge function secrets
//    (never VITE_ variables, which ship to the browser).
// 2. Add an edge function (e.g. `products`) that signs the SearchItems / GetItems
//    calls and returns Product-shaped JSON (asin, name, brand, price, categories).
// 3. Implement `liveSource` below with fetch() to that function, and return it
//    from getProductSource() when it's configured. Links still go through
//    amazonUrl() so the Associates tag and rel="sponsored" stay consistent.

import { fetchAddedGifts } from "../api";
import { mergeAdded } from "./added";
import { PRODUCTS, type Product } from "./catalog";
import { filterProducts, type GiftQuery } from "./filter";

export interface ProductSource {
  /** Short id for logs and docs, e.g. "curated" or "amazon-creators-api". */
  readonly id: string;
  /** True when prices come live from Amazon (then the "~" approximations can go). */
  readonly live: boolean;
  /** Products matching a search / category / budget / brand query. */
  search(query: GiftQuery): Promise<Product[]>;
  /** One product by ASIN, or null. */
  get(asin: string): Promise<Product | null>;
}

/** The hand-picked catalog in catalog.ts, filtered in the browser. */
export function curatedSource(products: Product[] = PRODUCTS): ProductSource {
  return {
    id: "curated",
    live: false,
    search: async (query) => filterProducts(products, query),
    get: async (asin) => products.find((p) => p.asin === asin) ?? null,
  };
}

let source: ProductSource | null = null;
export function getProductSource(): ProductSource {
  source ??= curatedSource();
  return source;
}

let withAdded: Promise<ProductSource> | null = null;
/** The catalog plus the gifts German added from the admin page (loaded once per visit). */
export function loadProductSource(): Promise<ProductSource> {
  withAdded ??= fetchAddedGifts().then((added) => (source = curatedSource(mergeAdded(PRODUCTS, added)))).catch(() => {
    // Keep the built-in guide available offline; do not cache a failed load forever.
    withAdded = null;
    return getProductSource();
  });
  return withAdded;
}

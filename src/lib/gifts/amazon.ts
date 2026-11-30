import { AMAZON_ASSOCIATE_TAG } from "../../config";

const ASIN = /^[A-Z0-9]{10}$/;
const TAG = /^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/;

/** rel for every outbound Amazon link: paid link, no SEO credit, no window.opener. */
export const AFFILIATE_REL = "sponsored nofollow noopener";

/**
 * The one place Amazon links are built: https://www.amazon.com/dp/{ASIN}?tag={tag}.
 * The tag comes from VITE_AMAZON_ASSOCIATE_TAG; when it's unset (or malformed)
 * the link still works, just without a tag.
 */
export function amazonUrl(asin: string, tag: string = AMAZON_ASSOCIATE_TAG): string {
  const id = asin.trim().toUpperCase();
  if (!ASIN.test(id)) throw new Error(`Not an ASIN: ${asin}`);
  const base = `https://www.amazon.com/dp/${id}`;
  const t = tag.trim();
  return TAG.test(t) ? `${base}?tag=${encodeURIComponent(t)}` : base;
}

/** True for Amazon product links that carry an Associates tag (used to mark wishlist links as sponsored). */
export function isTaggedAmazonUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return /(^|\.)amazon\.com$/.test(u.hostname) && u.searchParams.has("tag");
  } catch {
    return false;
  }
}

/** "~$24", or "Any amount" when the buyer picks the value. */
export function approxPrice(price: number | null): string {
  return price === null ? "Any amount" : `~$${Math.round(price)}`;
}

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

/**
 * Amazon's affiliate image link for an ASIN (the SiteStripe / widget "AsinImage"
 * format). Amazon serves it from its own servers; we only hotlink it.
 */
export function amazonWidgetImage(asin: string, tag: string = AMAZON_ASSOCIATE_TAG): string {
  const id = asin.trim().toUpperCase();
  if (!ASIN.test(id)) throw new Error(`Not an ASIN: ${asin}`);
  const t = TAG.test(tag.trim()) ? `&tag=${encodeURIComponent(tag.trim())}` : "";
  return `https://ws-na.amazon-adsystem.com/widgets/q?_encoding=UTF8&ASIN=${id}&Format=_SL250_&ID=AsinImage&MarketPlace=US&ServiceVersion=20070822&WS=1${t}`;
}

/**
 * Amazon's ASIN-addressed product image on its own CDN (the /images/P/{ASIN} form
 * the affiliate widgets serve). Tried first: ad blockers block amazon-adsystem.com,
 * this host isn't, and it's the one we could verify image by image.
 */
export function amazonCdnImage(asin: string): string {
  const id = asin.trim().toUpperCase();
  if (!ASIN.test(id)) throw new Error(`Not an ASIN: ${asin}`);
  return `https://m.media-amazon.com/images/P/${id}.01._SCLZZZZZZZ_SX500_.jpg`;
}

/**
 * Image URLs for a product tile, tried in order; the tile shows an icon if all fail.
 * Brand photo when the catalog sets one (Amazon's image for that ASIN is missing or wrong),
 * otherwise Amazon's ASIN image on its CDN, then the AsinImage widget link.
 */
export function productImages(p: { asin: string; brandImage?: string }): string[] {
  return p.brandImage ? [p.brandImage] : [amazonCdnImage(p.asin), amazonWidgetImage(p.asin)];
}

/** "~$24", or "Any amount" when the buyer picks the value. */
export function approxPrice(price: number | null): string {
  return price === null ? "Any amount" : `~$${Math.round(price)}`;
}

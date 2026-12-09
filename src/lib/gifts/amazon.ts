import { AMAZON_ASSOCIATE_TAG } from "../../config";

const ASIN = /^[A-Z0-9]{10}$/;
const TAG = /^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/;

/** rel for every outbound Amazon link: paid link, no SEO credit, no window.opener. */
export const AFFILIATE_REL = "sponsored nofollow noopener noreferrer";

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

/** Build a tagged Amazon shopping search, separate from a specific product listing. */
export function amazonSearchUrl(query: string, tag: string = AMAZON_ASSOCIATE_TAG, budget?: { min?: number; max?: number }): string {
  const term = query.trim();
  if (!term) throw new Error("Missing shopping search");
  const url = new URL("https://www.amazon.com/s");
  url.searchParams.set("k", term);
  if (budget && (budget.min !== undefined || budget.max !== undefined)) {
    const cents = (value?: number) => value === undefined ? "" : String(Math.round(value * 100));
    url.searchParams.set("rh", `p_36:${cents(budget.min)}-${cents(budget.max)}`);
  }
  if (TAG.test(tag.trim())) url.searchParams.set("tag", tag.trim());
  return url.toString();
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

/** "$39~" for $39.28 (rounded down to the whole dollar, with a tilde), or "Any amount" when the buyer picks the value. */
export function floorPrice(price: number | null): string {
  return price === null ? "Any amount" : `$${Math.floor(price + 1e-9)}~`;
}

/** "Dec 9" for "2026-12-09" (a plain calendar date, so no time zone shifts it); "" if it isn't one. */
export function shortDate(iso?: string): string {
  const m = iso?.match(/^\d{4}-(\d{2})-(\d{2})$/);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return m && Number(m[1]) >= 1 && Number(m[1]) <= 12 ? `${months[Number(m[1]) - 1]} ${Number(m[2])}` : "";
}

/**
 * The ASIN from an amazon.com product link (…/dp/{ASIN}, /gp/product/{ASIN}, /gp/aw/d/{ASIN})
 * or a bare ASIN; null for anything else (other sites, amzn.to short links, search pages).
 */
export function parseAsin(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9]{10}$/.test(s)) return /\d/.test(s) || /^B0/i.test(s) ? s.toUpperCase() : null;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (!/(^|\.)amazon\.com$/i.test(u.hostname)) return null;
  const m = u.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/ASIN|o\/ASIN)\/([A-Za-z0-9]{10})(?:[/?#]|$)/);
  return m ? m[1].toUpperCase() : null;
}

/** Any Amazon-owned host (amazon.*, its media and image CDNs). */
const AMAZON_IMAGE_HOST = /amazon/i;

/** True when the URL is Amazon's official ASIN image (the same form amazonCdnImage() builds). */
export function isOfficialAmazonImage(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname === "m.media-amazon.com" && /^\/images\/P\/[A-Z0-9]{10}\.[^/]+$/.test(u.pathname);
  } catch {
    return false;
  }
}

/**
 * Checks an image URL pasted for an added gift (CONTRACT.md "Affiliate links").
 * Blank = Amazon's official image for the ASIN. Allowed: a brand's own https photo, or
 * Amazon's official /images/P/{ASIN} image for the same ASIN. Refused: scraped /images/I/ IDs
 * and any other Amazon image host or form.
 */
export function checkGiftImage(raw: string, asin: string | null): { value: string | null; error?: string } {
  const s = raw.trim();
  if (!s) return { value: null };
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return { value: null, error: "That image address isn't a full link. It should start with https://" };
  }
  if (u.protocol !== "https:") return { value: null, error: "Use an https:// image address." };
  if (/\/images\/I\//.test(u.pathname)) {
    return { value: null, error: "That's a scraped Amazon photo (/images/I/…), which Amazon's rules don't allow. Leave the image blank to use Amazon's official image for this ASIN, or paste the brand's own product photo." };
  }
  if (AMAZON_IMAGE_HOST.test(u.hostname)) {
    if (!isOfficialAmazonImage(s)) return { value: null, error: "The only Amazon image allowed is its official per-ASIN image (the one shown when you leave this blank). Easiest: leave the image blank." };
    const id = u.pathname.split("/")[3]?.split(".")[0];
    if (asin && id !== asin) return { value: null, error: "That Amazon image belongs to a different ASIN than the link." };
  }
  if (s.length > 600) return { value: null, error: "That image address is too long." };
  return { value: s };
}

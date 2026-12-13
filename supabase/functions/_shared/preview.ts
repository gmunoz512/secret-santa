// Pure helpers for the link-preview function (tested in Node).

// Conservative policy for a product preview: ordinary DNS hostnames only.
// Special-purpose addresses are intentionally rejected even if some are globally
// reachable. See IANA IPv4 and IPv6 special-purpose address registries.
const LOCAL_SUFFIXES = new Set(["localhost", "local", "internal", "lan", "home", "corp", "arpa", "test", "invalid", "example", "onion"]);

export function isSafeUrl(raw: string): URL | null {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password || u.port) return null; // URL strips the protocol's default port.
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  const labels = host.split(".");
  if (host.length > 253 || labels.length < 2 || LOCAL_SUFFIXES.has(labels[labels.length - 1])) return null;
  if (!labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return null;
  if (!/^[a-z]/.test(labels[labels.length - 1])) return null; // no IP literals or numeric aliases
  u.hostname = host;
  return u;
}

/** Accept only ordinary public unicast DNS answers. Unknown/malformed answers fail closed. */
export function isPublicIp(raw: string): boolean {
  const v4 = raw.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b, c, d] = v4.slice(1).map(Number);
    if ([a, b, c, d].some(n => n > 255)) return false;
    return !(
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)) || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113)
    );
  }
  if (!/^[0-9a-f:]+$/i.test(raw) || !raw.includes(":")) return false;
  try {
    const canonical = new URL("https://[" + raw + "]/").hostname.slice(1, -1);
    const [first, second] = canonical.split(":");
    const a = parseInt(first, 16), b = parseInt(second || "0", 16);
    // Ordinary global unicast only; reject special-use, transition and documentation ranges.
    return a >= 0x2000 && a <= 0x3fff &&
      !(a === 0x2001 && (b < 0x200 || b === 0xdb8)) &&
      a !== 0x2002 && !(a === 0x3fff && b < 0x1000);
  } catch { return false; }
}

export function publicDnsAnswers(ips: readonly string[]): boolean {
  return ips.length > 0 && ips.every(isPublicIp);
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

/** Finds og:image / twitter:image in a page's HTML and resolves it against the page URL. Https only. */
export function findImage(html: string, pageUrl: string): string | null {
  const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
  const wanted = ["og:image:secure_url", "og:image", "og:image:url", "twitter:image", "twitter:image:src"];
  const found = new Map<string, string>();
  for (const tag of metas) {
    const key = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    const content = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1];
    if (key && content && wanted.includes(key) && !found.has(key)) found.set(key, decode(content.trim()));
  }
  for (const key of wanted) {
    const value = found.get(key);
    if (!value) continue;
    try {
      const abs = new URL(value, pageUrl);
      if (abs.protocol === "http:") abs.protocol = "https:";
      const safe = isSafeUrl(abs.href);
      if (safe?.protocol === "https:" && safe.href.length <= 800) return safe.href;
    } catch {
      // ignore malformed
    }
  }
  return null;
}

/**
 * The ASIN from an Amazon product URL (…/dp/{ASIN}, /gp/product/{ASIN}, /gp/aw/d/{ASIN}).
 * a.co and amzn.to short links redirect to one of these, so the redirect target
 * carries the ASIN even though Amazon serves bots a page with no og:image.
 */
export function amazonAsinFromUrl(raw: string): string | null {
  let u: URL;
  try { u = new URL(raw); } catch { return null; }
  if (!/(^|\.)amazon\.[a-z.]+$/i.test(u.hostname)) return null;
  const m = u.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/ASIN|o\/ASIN)\/([A-Za-z0-9]{10})(?:[/?#]|$)/);
  return m ? m[1].toUpperCase() : null;
}

/** Amazon's official ASIN-addressed product image on its CDN (same form the gift guide hotlinks). */
export function amazonCdnImage(asin: string): string | null {
  const id = asin.trim().toUpperCase();
  return /^[A-Z0-9]{10}$/.test(id) ? `https://m.media-amazon.com/images/P/${id}.01._SCLZZZZZZZ_SX500_.jpg` : null;
}

/** Bound the entire operation, including promises (such as DNS) that do not accept a signal. */
export function beforeDeadline<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(signal.reason ?? new Error("Preview deadline exceeded"));
    signal.addEventListener("abort", abort, { once: true });
    work.then(
      value => { signal.removeEventListener("abort", abort); if (signal.aborted) abort(); else resolve(value); },
      error => { signal.removeEventListener("abort", abort); reject(error); },
    );
    if (signal.aborted) { signal.removeEventListener("abort", abort); abort(); }
  });
}

/** Read only the byte budget, including a final oversized chunk. Cancel unread data.
 * Strict mode rejects oversize request bodies instead of parsing a truncated prefix. */
export async function readBoundedText(
  body: ReadableStream<Uint8Array> | null, limit: number, signal: AbortSignal, strict = false,
): Promise<string> {
  if (!body) return "";
  const reader = body.getReader();
  const buffer = new Uint8Array(limit);
  let size = 0;
  try {
    while (size < limit || strict) {
      signal.throwIfAborted();
      const { done, value } = await beforeDeadline(reader.read(), signal);
      if (done) break;
      const remaining = limit - size;
      if (strict && value.length > remaining) throw new Error("Body too large");
      const length = Math.min(remaining, value.length);
      buffer.set(value.subarray(0, length), size);
      size += length;
    }
    return new TextDecoder().decode(buffer.subarray(0, size));
  } finally {
    // Do not let an uncooperative upstream cancellation extend the deadline.
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

/** Admit outbound previews only on an explicit successful reservation.
 * Fixed trusted database URL and server credential, never the caller's headers.
 * Errors or unavailable budget service fail closed; manual wish entry remains usable.
 */
export async function reservePreviewBudget(
  base: string | undefined, key: string | undefined, signal: AbortSignal,
  fetchFn: typeof fetch = fetch,
): Promise<boolean> {
  if (!base || !key || signal.aborted) return false;
  try {
    const result = await fetchFn(base.replace(/\/+$/, "") + "/rest/v1/rpc/reserve_preview_budget", {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: "{}",
      redirect: "error",
      signal,
    });
    return result.ok && (await result.json()) === true;
  } catch { return false; }
}

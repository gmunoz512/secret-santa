// Pure helpers for the link-preview function (tested in Node).

/** Only public http(s) URLs: no credentials, no local/private hosts, default ports. */
export function isSafeUrl(raw: string): URL | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password) return null;
  if (u.port && u.port !== "80" && u.port !== "443") return null;
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal") || host === "localhost") return null;
  if (isPrivateIp(host)) return null;
  return u;
}

export function isPrivateIp(host: string): boolean {
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return (
      a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
    );
  }
  if (host.includes(":")) {
    const h = host.toLowerCase();
    return h === "::1" || h === "::" || h.startsWith("fc") || h.startsWith("fd") || h.startsWith("fe80") || h.startsWith("::ffff:");
  }
  return false;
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
      if (abs.protocol === "https:" && abs.href.length <= 800) return abs.href;
    } catch {
      // ignore malformed
    }
  }
  return null;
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

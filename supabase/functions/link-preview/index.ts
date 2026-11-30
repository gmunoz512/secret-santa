// POST { url } -> { image: string | null }
// Finds a product photo (og:image) for a wishlist link. Server side so the
// browser doesn't hit CORS walls; only public http(s) hosts, 6s timeout,
// first 400 KB of HTML, redirects re-checked hop by hop.
import { findImage, isPrivateIp, isSafeUrl } from "../_shared/preview.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function resolvesPublic(host: string): Promise<boolean> {
  if (/^[\d.]+$/.test(host) || host.includes(":")) return !isPrivateIp(host);
  try {
    const ips = [
      ...(await Deno.resolveDns(host, "A").catch(() => [] as string[])),
      ...(await Deno.resolveDns(host, "AAAA").catch(() => [] as string[])),
    ];
    return ips.length > 0 && ips.every((ip) => !isPrivateIp(ip));
  } catch {
    return false;
  }
}

async function fetchHtml(start: URL): Promise<{ html: string; url: string } | null> {
  let url = start;
  for (let hop = 0; hop < 4; hop++) {
    if (!(await resolvesPublic(url.hostname))) return null;
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 SantaclaudeLinkPreview/1.0 (+https://santaclaude.vercel.app)",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (res.status >= 300 && res.status < 400) {
      const next = res.headers.get("location");
      await res.body?.cancel();
      const safe = next ? isSafeUrl(new URL(next, url).href) : null;
      if (!safe) return null;
      url = safe;
      continue;
    }
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) {
      await res.body?.cancel();
      return null;
    }
    const reader = res.body!.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (size < 400_000) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
    }
    await reader.cancel();
    const buf = new Uint8Array(size);
    let off = 0;
    for (const c of chunks) {
      buf.set(c.subarray(0, Math.min(c.length, size - off)), off);
      off += c.length;
      if (off >= size) break;
    }
    return { html: new TextDecoder().decode(buf), url: url.href };
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  let raw: unknown;
  try {
    ({ url: raw } = await req.json());
  } catch {
    return json({ error: "Send { url }." }, 400);
  }
  if (typeof raw !== "string" || raw.length > 500) return json({ image: null });
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const url = isSafeUrl(withScheme);
  if (!url) return json({ image: null });
  try {
    const page = await fetchHtml(url);
    return json({ image: page ? findImage(page.html, page.url) : null });
  } catch {
    return json({ image: null });
  }
});

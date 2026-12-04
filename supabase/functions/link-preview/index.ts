// POST { url } -> { image: string | null }
// Finds a product photo (og:image) for a wishlist link. Server side so the
// browser doesn't hit CORS walls; only public http(s) hosts, one 10s deadline,
// 4 KiB request / 400 KB HTML caps, redirects re-checked hop by hop.
import { beforeDeadline, findImage, isSafeUrl, publicDnsAnswers, readBoundedText, reservePreviewBudget } from "../_shared/preview.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function resolvesPublic(host: string): Promise<boolean> {
  try {
    const ips = [
      ...(await Deno.resolveDns(host, "A").catch(() => [] as string[])),
      ...(await Deno.resolveDns(host, "AAAA").catch(() => [] as string[])),
    ];
    return publicDnsAnswers(ips);
  } catch {
    return false;
  }
}

async function fetchHtml(start: URL, signal: AbortSignal): Promise<{ html: string; url: string } | null> {
  let url = start;
  for (let hop = 0; hop < 4; hop++) {
    signal.throwIfAborted();
    if (!(await beforeDeadline(resolvesPublic(url.hostname), signal))) return null;
    signal.throwIfAborted();
    const res = await fetch(url, {
      redirect: "manual",
      signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 SantacloLinkPreview/1.0 (+https://santaclo.app)",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (res.status >= 300 && res.status < 400) {
      const next = res.headers.get("location");
      void res.body?.cancel().catch(() => {});
      const safe = next ? isSafeUrl(new URL(next, url).href) : null;
      if (!safe) return null;
      url = safe;
      continue;
    }
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) {
      void res.body?.cancel().catch(() => {});
      return null;
    }
    return { html: await readBoundedText(res.body, 400_000, signal), url: url.href };
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const signal = AbortSignal.timeout(10_000);
  const contentLength = req.headers.get("content-length");
  if (contentLength && Number(contentLength) > 4096) return json({ image: null });
  let raw: unknown;
  try {
    ({ url: raw } = JSON.parse(await readBoundedText(req.body, 4096, signal, true)));
  } catch {
    return json({ error: "Send { url }." }, 400);
  }
  if (typeof raw !== "string" || raw.length > 500) return json({ image: null });
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const url = isSafeUrl(withScheme);
  if (!url) return json({ image: null });
  try {
    const admitted = await reservePreviewBudget(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), signal);
    if (!admitted) return json({ image: null });
    const page = await fetchHtml(url, signal);
    return json({ image: page ? findImage(page.html, page.url) : null });
  } catch {
    return json({ image: null });
  }
});

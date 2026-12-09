#!/usr/bin/env python3
"""Refresh Amazon prices and sale flags for every gift in the catalog.

Run from the repo root:   npm run prices:refresh      (or: python3 scripts/refresh_prices.py)

What it does
  1. Finds every ASIN in src/lib/gifts/{catalog,verifiedRecommendations,bandExpansion}.ts.
  2. Fetches each amazon.com/dp/{ASIN} page (throttled, a few workers, retries with backoff),
     reads the buy-box price, Amazon's struck-through list price and any deal badge.
  3. Rewrites src/lib/gifts/priceData.ts. The app overlays it on the catalog, so a changed
     price automatically re-files the gift into the right budget guide, and a gift with no
     buy box is hidden until it comes back.
  4. Writes docs/price-audit-latest.json with one row per gift (status, old/new price,
     tier change, sale info) and prints a summary.

A gift counts as "on sale" only when Amazon itself shows it: a deal badge, or a list price
at least 10% above the current price. Nothing is guessed. If a page can't be read (blocked,
captcha, timeout), the previous values are kept and it is reported as "couldnt_read".
If more than 30% can't be read the run aborts without touching any file.

Needs: python3 (3.9+, stdlib only), curl, outbound HTTPS to www.amazon.com. No env vars, no keys.
Options: --workers N (default 3)  --delay SECONDS (default 3)  --only ASIN[,ASIN]  --dry-run
"""
import argparse, tempfile, threading, concurrent.futures as cf, datetime, html, json, random, re, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ["catalog.ts", "verifiedRecommendations.ts", "bandExpansion.ts"]
DATA = ROOT / "src/lib/gifts/priceData.ts"
AUDIT = ROOT / "docs/price-audit-latest.json"
UAS = [
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
]
SALE_MIN_DISCOUNT = 0.10

def tier(p):
    if p is None: return None
    if p <= 25: return "under25"
    if p <= 50: return "25to50"
    if p < 100: return "50to100"
    return "over100"

def catalog():
    """ASIN -> (name, catalog price) from the three source files, in file order."""
    out = {}
    for f in SOURCES:
        s = (ROOT / "src/lib/gifts" / f).read_text()
        for m in re.finditer(r'\basin"?: "([A-Z0-9]{10})"', s):
            chunk = s[m.end(): m.end() + 600]
            n = re.search(r'\bname"?: "((?:[^"\\]|\\.)*)"', chunk)
            pr = re.search(r'\bprice"?: (null|[0-9.]+)', chunk)
            out.setdefault(m.group(1), (n.group(1) if n else m.group(1), None if not pr or pr.group(1) == "null" else float(pr.group(1))))
    return out

def load_previous():
    s = DATA.read_text() if DATA.exists() else ""
    m = re.search(r"PRICE_DATA: Record<string, PriceInfo> = (\{.*?\n?\});\n", s, re.S)
    prices = json.loads(m.group(1)) if m else {}
    u = re.search(r"UNAVAILABLE: string\[\] = (\[.*?\]);", s, re.S)
    return prices, (json.loads(u.group(1)) if u else [])

_local = threading.local()

def jar():
    """One cookie jar per worker thread: a browser-like session gets far fewer captchas."""
    if not hasattr(_local, "jar"):
        _local.jar = tempfile.NamedTemporaryFile(prefix="amz-jar-", suffix=".txt", delete=False).name
        _local.ua = random.choice(UAS)  # same browser identity for the whole session
    return _local.jar

def fetch(asin, attempt):
    r = subprocess.run(["curl", "-s", "--compressed", "-m", "40", "-L", "-c", jar(), "-b", jar(), "-A", (jar() and _local.ua),
                        "-H", "Accept-Language: en-US,en;q=0.9", "-w", "\n%{http_code}", f"https://www.amazon.com/dp/{asin}"],
                       capture_output=True)
    b = r.stdout
    return b[-3:].decode(errors="ignore"), b[:-4].decode("utf-8", "ignore")

def money(x): return float(x.replace(",", ""))

def parse(code, t):
    if code != "200": return {"status": "couldnt_read", "note": f"http {code}"}
    if "productTitle" not in t:
        return {"status": "couldnt_read", "note": "captcha" if re.search(r"captcha|Robot Check|api-services-support", t, re.I) else "no product page"}
    core = re.search(r'id="corePrice(?:Display_desktop)?_feature_div".*?a-offscreen">\$([0-9,]+\.\d\d)', t, re.S) \
        or re.search(r'id="apex_desktop".*?a-offscreen">\$([0-9,]+\.\d\d)', t, re.S)
    price = money(core.group(1)) if core else None
    av = re.search(r'id="availability".*?<span[^>]*>\s*([^<]+?)\s*<', t, re.S)
    avail = av.group(1) if av else ""
    buyable = 'id="add-to-cart-button' in t or bool(re.match(r"(In Stock|Only \d+ left|Usually ships)", avail, re.I))
    if price is None or not buyable:
        return {"status": "unavailable", "note": "no buy box" if price is None else (avail or "no add-to-cart")}
    lst = re.search(r'apex-basisprice-value[^>]*data-a-strike="true"[^>]*>\s*<span class="a-offscreen">\$([0-9,]+\.\d\d)', t)
    list_price = money(lst.group(1)) if lst else None
    # Only a "List Price" / "Was" strikethrough is a real markdown. "Typical price" and
    # similar labels are not, so they never count.
    block = re.sub(r"<style.*?</style>|<script.*?</script>", "", t[t.find('id="corePriceDisplay_desktop_feature_div"'):][:12000], flags=re.S)
    if list_price is not None and not re.search(r"\b(List Price|Was)\s*:", re.sub(r"<[^>]+>", " ", block)): list_price = None
    sv = re.search(r'savingsPercentage[^>]*>\s*-?(\d+)%', t)
    deal = re.search(r'id="dealBadge_feature_div"[^>]*>(.*?)</div>\s*<div id=', t, re.S)
    deal_text = ""
    if deal:
        txt = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<style.*?</style>|<script.*?</script>", "", deal.group(1), flags=re.S)))).strip()
        m = re.search(r"[A-Z][A-Za-z\-]*(?: [A-Za-z\-]+){0,3}? [Dd]eal(?: selling fast)?", txt)
        deal_text = m.group(0) if m else ""
    discounted = list_price is not None and list_price > price and int(list_price) > int(price) and price <= list_price * (1 - SALE_MIN_DISCOUNT)
    return {"status": "ok", "price": price, "listPrice": list_price, "savingsPct": int(sv.group(1)) if sv else None,
            "dealBadge": deal_text or None, "onSale": bool(discounted or deal_text), "avail": avail}

def check(asin, delay):
    """Read one page. Unreadable (captcha/blocked): back off and retry. 'Unavailable' is only
    believed after 3 separate fetches agree, because Amazon sometimes serves a stripped page."""
    res = None; unavailable_seen = 0
    t0 = time.time()
    for k in range(7):
        res = parse(*fetch(asin, k))
        print(f"    {asin} try {k + 1}: {res['status']} {res.get('note', '')} ({time.time() - t0:.0f}s)", flush=True)
        if res["status"] == "ok": break
        if res["status"] == "unavailable":
            unavailable_seen += 1
            if unavailable_seen >= 3: break
            time.sleep(5)
        else:
            time.sleep(8 * (k + 1))
    time.sleep(random.uniform(delay, delay + 2))
    return asin, res

def ts(prices, unavailable, today):
    body = json.dumps(dict(sorted(prices.items())), indent=1, ensure_ascii=False)
    return f'''// Generated by scripts/refresh_prices.py on {today}. Do not edit by hand; run `npm run prices:refresh`.
export type PriceInfo = {{
  /** Amazon's buy-box price when it was last checked, in dollars. */
  price: number;
  /** Amazon's struck-through list/was price. Only set when the gift is on sale. */
  listPrice?: number;
  onSale?: boolean;
  /** Local (America/New_York) date of the check, YYYY-MM-DD. */
  checkedAt: string;
}};
export const PRICE_DATA: Record<string, PriceInfo> = {body};
/** Gifts with no Amazon buy box at the last check. Hidden from the guide until they return. */
export const UNAVAILABLE: string[] = {json.dumps(sorted(unavailable))};
'''

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workers", type=int, default=3); ap.add_argument("--delay", type=float, default=3.0)
    ap.add_argument("--only", default=""); ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    cat = catalog(); prev, prev_off = load_previous()
    asins = [x for x in a.only.split(",") if x] or [x for x, (_, p) in cat.items() if p is not None]
    today = datetime.date.today().isoformat()
    print(f"Checking {len(asins)} gifts with {a.workers} workers...", flush=True)
    results = {}
    with cf.ThreadPoolExecutor(max_workers=a.workers) as pool:
        futs = [pool.submit(check, x, a.delay) for x in asins]
        for i, f in enumerate(cf.as_completed(futs), 1):
            asin, r = f.result(); results[asin] = r
            if i % 20 == 0 or i == len(asins): print(f"  {i}/{len(asins)}", flush=True)
    bad = [x for x, r in results.items() if r["status"] == "couldnt_read"]
    if len(bad) > 0.3 * len(asins):
        print(f"ABORT: {len(bad)}/{len(asins)} pages couldn't be read (Amazon is probably blocking). Nothing was changed.", file=sys.stderr)
        sys.exit(2)
    prices = dict(prev); off = set(prev_off); rows = []
    for asin in asins:
        r = results[asin]; name, base = cat.get(asin, (asin, None))
        old = prev.get(asin, {}).get("price", base)
        row = {"asin": asin, "name": name, "oldPrice": old, "status": r["status"]}
        if r["status"] == "ok":
            off.discard(asin)
            info = {"price": r["price"], "checkedAt": today}
            if r["onSale"]:
                info["onSale"] = True
                if r["listPrice"] and r["listPrice"] > r["price"]: info["listPrice"] = r["listPrice"]
            prices[asin] = info
            row.update(newPrice=r["price"], listPrice=r["listPrice"], savingsPct=r["savingsPct"], dealBadge=r["dealBadge"], onSale=r["onSale"],
                       tierBefore=tier(old), tierAfter=tier(r["price"]))
        elif r["status"] == "unavailable":
            off.add(asin); prices.pop(asin, None); row.update(note=r["note"], tierBefore=tier(old))
        else:
            row.update(note=r["note"])  # keep previous values
        rows.append(row)
    summary = {s: sum(r["status"] == s for r in rows) for s in ("ok", "unavailable", "couldnt_read")}
    summary["onSale"] = sum(bool(r.get("onSale")) for r in rows)
    summary["tierChanged"] = sum(r["status"] == "ok" and r["tierBefore"] != r["tierAfter"] for r in rows)
    print(json.dumps(summary))
    for r in rows:
        if r["status"] == "ok" and r["tierBefore"] != r["tierAfter"]: print(f"  re-filed {r['asin']} {r['name'][:50]}: {r['tierBefore']} -> {r['tierAfter']} (${r['oldPrice']} -> ${r['newPrice']})")
        if r["status"] == "unavailable": print(f"  unavailable {r['asin']} {r['name'][:50]}: {r['note']}")
        if r["status"] == "couldnt_read": print(f"  couldn't read {r['asin']} {r['name'][:50]}: {r['note']} (kept previous)")
    if a.dry_run: print("dry run: no files written"); return
    DATA.write_text(ts(prices, off, today))
    AUDIT.parent.mkdir(exist_ok=True)
    AUDIT.write_text(json.dumps({"checkedAt": today, "summary": summary, "gifts": rows}, indent=1, ensure_ascii=False))
    print(f"wrote {DATA.relative_to(ROOT)} and {AUDIT.relative_to(ROOT)}")

if __name__ == "__main__":
    main()

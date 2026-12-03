"""Read-only live browser check of every actual gift card, with real image requests."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = os.environ.get("GIFT_AUDIT_URL", "https://santaclo.app/gifts")
OUT = Path("live-gift-browser-audit")
OUT.mkdir(exist_ok=True)
report = {}
with sync_playwright() as p:
    browser = p.chromium.launch()
    for label, viewport in [("desktop", {"width": 1440, "height": 900}), ("mobile", {"width": 390, "height": 844})]:
        context = browser.new_context(viewport=viewport, is_mobile=label == "mobile", device_scale_factor=1, has_touch=label == "mobile")
        page = context.new_page()
        failures = []
        page.on("requestfailed", lambda req: failures.append({"url": req.url, "reason": req.failure}) if req.resource_type == "image" else None)
        page.on("response", lambda res: failures.append({"url": res.url, "status": res.status}) if res.request.resource_type == "image" and res.status >= 400 else None)
        page.goto(BASE, wait_until="domcontentloaded", timeout=60000)
        page.wait_for_function("document.querySelectorAll('.gg-grid .gg-card').length >= 201", timeout=30000)
        # Trigger native lazy loading in bounded batches; no interception or mocked images.
        cards = page.locator(".gg-grid .gg-card")
        total = cards.count()
        for i in range(0, total, 12):
            cards.nth(i).scroll_into_view_if_needed(timeout=10000)
            page.evaluate("""([start, end]) => {
              const cards = document.querySelectorAll('.gg-grid .gg-card');
              for (let i = start; i < end; i++) {
                const img = cards[i]?.querySelector('.gg-img img');
                if (img) img.loading = 'eager';
              }
            }""", [i, min(i + 12, total)])
            page.wait_for_timeout(350)
        page.wait_for_function("""() => [...document.querySelectorAll('.gg-grid .gg-card')].every(c => {
          const img = c.querySelector('.gg-img img');
          return c.querySelector('.gg-img__fallback') || (img && img.complete && img.naturalWidth > 1 && img.naturalHeight > 1);
        })""", timeout=90000)
        rows = page.evaluate("""() => [...document.querySelectorAll('.gg-grid .gg-card')].map(c => {
          const img = c.querySelector('.gg-img img');
          return { name: c.querySelector('.gg-card__name')?.textContent, brand: c.querySelector('.gg-card__brand')?.textContent, url: img?.currentSrc || null, loaded: !!img && img.complete && img.naturalWidth > 1 && img.naturalHeight > 1 && img.getBoundingClientRect().width > 0, width: img?.naturalWidth || 0, height: img?.naturalHeight || 0 };
        })""")
        missing = [r for r in rows if not r["loaded"]]
        report[label] = {"total": total, "loaded": total - len(missing), "missing": missing, "requests": failures, "products": rows}
        print(f"{label}: {total-len(missing)}/{total} visible product photos; {len(missing)} missing", flush=True)
        for row in missing:
            print(json.dumps(row), flush=True)
        page.evaluate("window.scrollTo(0, 0)")
        page.screenshot(path=str(OUT / f"{label}-gift-guide.png"))
        (OUT / "results.json").write_text(json.dumps(report, indent=2))
        context.close()
    browser.close()
raise SystemExit(1 if any(r["missing"] for r in report.values()) else 0)

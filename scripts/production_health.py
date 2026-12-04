"""Read-only synthetic checks on the deployed public Santacló site.

No account, real exchange token, personal data, message, or mutation is used.
Run against the public production hostname only. Failures report fixed check
names rather than raw URLs, response bodies, console messages or tracebacks.
"""
import json
import sys
import time
import urllib.request
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

BASE = "https://santaclo.app"
# Deliberately invalid synthetic route; only inspect HTTP response headers.
PRIVATE_PATHS = ("/p/healthcheck-invalid-token-0000", "/join/healthcheck", "/claim/healthcheck", "/ready/healthcheck-invalid-token-0000", "/signin", "/settings", "/exchanges", "/wishes", "/people", "/new/occasion", "/quick", "/admin/gifts")


def check_headers():
    for path in PRIVATE_PATHS:
        with urllib.request.urlopen(BASE + path, timeout=20) as response:
            assert response.status == 200
            assert urlsplit(response.url).hostname == "santaclo.app"
            assert "no-store" in response.headers.get("Cache-Control", "").lower()
            assert "noindex" in response.headers.get("X-Robots-Tag", "").lower()
            assert response.headers.get("Referrer-Policy") == "no-referrer"
    with urllib.request.urlopen(BASE + "/share-preview.jpg", timeout=20) as response:
        assert response.headers.get_content_type() == "image/jpeg"
        assert response.read(3) == b"\xff\xd8\xff"
    with urllib.request.urlopen(BASE + "/", timeout=20) as response:
        assert response.headers.get("X-Content-Type-Options") == "nosniff"
        assert response.headers.get("X-Frame-Options") == "DENY"
        assert "frame-ancestors 'none'" in response.headers.get("Content-Security-Policy", "")


def check_browser(browser, viewport):
    context = browser.new_context(viewport=viewport, service_workers="block")
    try:
        # Block all cross-origin requests and all non-read requests. This
        # intentionally tests the frontend, not live authentication or delivery.
        def intercept(route):
            request = route.request
            if urlsplit(request.url).netloc == "santaclo.app" and request.method in ("GET", "HEAD"):
                route.continue_()
            else:
                route.abort()
        context.route("**/*", intercept)
        page = context.new_page()
        errors = []
        failed_assets = []
        page.on("pageerror", lambda _: errors.append("javascript error"))
        def first_party_asset(url):
            parsed = urlsplit(url)
            return parsed.netloc == "santaclo.app" and parsed.path.startswith("/assets/")
        page.on("requestfailed", lambda request: failed_assets.append("asset request failed") if first_party_asset(request.url) else None)
        page.on("response", lambda response: failed_assets.append("asset response failed") if first_party_asset(response.url) and response.status >= 400 else None)
        response = page.goto(BASE + "/", wait_until="domcontentloaded", timeout=30000)
        assert response and response.ok
        expect(page.get_by_role("link", name="Get Started")).to_be_visible(timeout=15000)
        expect(page.locator(".entry-screen__frame, .welcome-reference").first).to_be_visible()
        # Same-document route transition verifies loading the deferred feature.
        page.evaluate("""() => { history.pushState(null, '', '/gifts'); window.dispatchEvent(new Event('santaclaude:navigate')); }""")
        expect(page.get_by_role("heading", name="Gift Guide", exact=True)).to_be_visible(timeout=20000)
        expect(page.locator(".gg-head__art")).to_have_js_property("naturalWidth", 302, timeout=15000)
        assert page.evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/assets/GiftGuide-'))")
        # Direct entry into another split route verifies SPA rewrite support.
        response = page.goto(BASE + "/wishes", wait_until="domcontentloaded", timeout=30000)
        assert response and response.ok
        expect(page.get_by_role("heading", name="My Wishlist", exact=True)).to_be_visible(timeout=20000)
        response = page.goto(BASE + "/privacy", wait_until="domcontentloaded", timeout=30000)
        assert response and response.ok
        expect(page.get_by_role("heading", name="Privacy & data use", exact=True)).to_be_visible(timeout=15000)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2")
        assert not errors and not failed_assets
    finally:
        context.close()


def main():
    checks = [("HTTP privacy headers and share image", check_headers)]
    results = []
    def run_check(name, check):
        start = time.monotonic()
        for attempt in range(2):
            try:
                check()
                results.append({"check": name, "status": "pass", "seconds": round(time.monotonic()-start, 1), "attempts": attempt+1})
                return
            except Exception:
                if attempt == 0:
                    time.sleep(3)
        results.append({"check": name, "status": "fail", "seconds": round(time.monotonic()-start, 1), "attempts": 2})
    for name, check in checks:
        run_check(name, check)
    with sync_playwright() as playwright:
        with playwright.chromium.launch() as browser:
            run_check("Mobile Chromium public routes", lambda: check_browser(browser, {"width": 390, "height": 844}))
            run_check("Desktop Chromium public routes", lambda: check_browser(browser, {"width": 1440, "height": 900}))
    print(json.dumps(results, indent=2))
    return 1 if any(row["status"] == "fail" for row in results) else 0


if __name__ == "__main__":
    sys.exit(main())

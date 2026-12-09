"""Read-only live integration smoke for a built candidate or deployed frontend.

Usage: python scripts/live_browser_smoke.py BASE_URL [SCREENSHOT_DIR]
Real Supabase reads only. No exchanges, accounts, notifications or contacts are
created. The personal wishlist is stored only in a fresh browser context.
"""
import re
import sys
import uuid
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1].rstrip("/")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "live-browser-screens")
OUT.mkdir(parents=True, exist_ok=True)
API_HOST = "gqpglwvsmyevtdnsvtwi.supabase.co"
READS = {"guide_gifts", "get_invite", "get_claim", "get_my_view", "get_my_view_snapshot"}
TOKEN = uuid.uuid4().hex
# General and personal invite routes accept 4–16 alphanumeric characters.
INVITE_CODE = uuid.uuid4().hex[:16]

def run(browser, label, viewport):
    context = browser.new_context(viewport=viewport, service_workers="block")
    blocked = []
    responses = []
    errors = []

    def intercept(route):
        req = route.request
        url = urlsplit(req.url)
        if url.hostname == API_HOST:
            if req.method == "OPTIONS":
                return route.continue_()
            if req.method == "POST" and url.path.startswith("/rest/v1/rpc/") and url.path.rsplit("/", 1)[-1] in READS:
                return route.continue_()
            if req.method == "POST" and url.path == "/functions/v1/notify" and req.post_data_json == {"status": True}:
                return route.continue_()
            blocked.append((req.method, url.path))
            return route.abort()
        if req.method not in {"GET", "HEAD", "OPTIONS"}:
            blocked.append((req.method, url.path))
            return route.abort()
        return route.continue_()

    context.route("**/*", intercept)
    page = context.new_page()
    page.on("pageerror", lambda exc: errors.append(type(exc).__name__))
    def record(response):
        url = urlsplit(response.url)
        if url.hostname == API_HOST and response.request.method != "OPTIONS":
            responses.append((url.path.rsplit("/", 1)[-1], response.status))
    page.on("response", record)

    def shot(name):
        page.screenshot(path=str(OUT / f"{label}-{name}.png"), full_page=True)

    try:
        page.goto(BASE + "/")
        expect(page.get_by_role("link", name="Get Started")).to_be_visible()
        page.get_by_role("link", name="Get Started").click()
        page.locator("#your-name").fill("Synthetic Guest")
        page.get_by_role("button", name="Continue as guest").click()
        expect(page.get_by_role("heading", name="Welcome to Santaclo!")).to_be_visible()
        page.goto(BASE + "/home")
        expect(page.get_by_role("link", name="Create New Exchange")).to_be_visible()
        shot("home")

        page.goto(BASE + "/gifts")
        expect(page.get_by_role("heading", name="Gift Guide", exact=True)).to_be_visible()
        page.get_by_role("button", name="Shop other stores").click()
        page.get_by_label("What are you looking for?", exact=True).fill("coffee & tea")
        expect(page.get_by_role("link", name="Search Target")).to_have_attribute("href", "https://www.target.com/s?searchTerm=coffee+%26+tea")
        expect(page.get_by_role("link", name="Search Etsy")).to_have_attribute("rel", "noopener noreferrer")
        page.keyboard.press("Escape")
        shot("gifts")
        page.wait_for_function("() => performance.getEntriesByType('resource').some(e => e.name.endsWith('/rpc/guide_gifts'))")

        # Every priced card shows the whole-dollar floor with a tilde ("$39~"), never cents
        # and never the old "Check today's price" line. (Prices move daily with
        # `npm run prices:refresh`, so this checks the format, not particular values.)
        for budget in ("25to50", "50to100"):
            page.goto(BASE + "/gifts?budget=" + budget)
            expect(page.locator(".gg-results .gg-card").first).to_be_visible()
            prices = page.locator(".gg-results .gg-card .gg-card__price > strong").all_inner_texts()
            assert prices and all(re.fullmatch(r"\$\d+~", t) for t in prices), f"Bad price format in {budget}: {prices[:5]}"
            expect(page.get_by_text("Check today's price")).to_have_count(0)
        shot("corrected-gift-prices")
        page.goto(BASE + "/wishes")
        expect(page.get_by_role("radio", name="Personal")).to_be_visible()
        page.locator(".empty-wish button").click()
        page.get_by_label("What would you like?").fill("Synthetic local scarf")
        page.get_by_role("button", name="Add to wishlist").click()
        expect(page.get_by_role("button", name="Edit Synthetic local scarf")).to_be_visible()
        page.reload()
        expect(page.get_by_role("button", name="Edit Synthetic local scarf")).to_be_visible()
        shot("guest-wishlist")

        page.goto(BASE + "/p/" + TOKEN)
        expect(page.get_by_role("heading", name="Nothing under this tree.")).to_be_visible(timeout=20000)
        shot("invalid-private-link")
        page.goto(BASE + "/claim/" + INVITE_CODE)
        expect(page.get_by_role("heading", name="Nothing under this tree.")).to_be_visible(timeout=20000)
        page.goto(BASE + "/join/" + INVITE_CODE)
        expect(page.get_by_role("heading", name="Nothing under this tree.")).to_be_visible(timeout=20000)
        assert any(n == "guide_gifts" and s == 200 for n, s in responses), "Live catalog read failed"
        assert any(n in {"get_my_view", "get_my_view_snapshot"} and s in {200, 404} for n, s in responses), "No real private-link validation"
        assert any(n == "get_claim" and s in {200, 404} for n, s in responses), "No real claim validation"
        assert any(n == "get_invite" and s in {200, 404} for n, s in responses), "No real invite validation"
        assert not blocked, f"Unexpected requests blocked: {blocked}"
        assert not errors, f"Unhandled browser exceptions: {errors}"
        print(f"{label}: live public reads, guest wishlist, retailer links and invalid-link handling passed")
    finally:
        context.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    try:
        run(browser, "phone", {"width": 390, "height": 844})
        run(browser, "desktop", {"width": 1440, "height": 900})
    finally:
        browser.close()

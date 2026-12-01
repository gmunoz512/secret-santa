"""Screenshot every flow screen at phone (390x844) and desktop (1440x900).

Usage: python3 scripts/screens.py <base_url> <out_dir>

Screens 1-3 run on a fresh "device". Screens 5-13 drive the real wizard (so
they also act as a smoke test of creating an exchange). Screens 14-15 use a
seeded, already-drawn exchange with wishlist photos fetched by the
link-preview function. Exits non-zero on any console error or page crash.
"""
import json, sys, time, urllib.error, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/")
OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
URL = "https://gqpglwvsmyevtdnsvtwi.supabase.co"
KEY = "sb_publishable_sT78yM15O2onT6uJ0Ow_TA_hCullxy_"

def post(path, args, tries=4):
    req = urllib.request.Request(f"{URL}{path}", json.dumps(args).encode(), {"apikey": KEY, "Content-Type": "application/json"})
    for i in range(tries):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=30).read() or "null")
        except urllib.error.URLError as e:  # flaky TLS on the box; HTTP errors are not retried
            if isinstance(e, urllib.error.HTTPError) or i == tries - 1: raise
            time.sleep(1.5)

rpc = lambda fn, args: post(f"/rest/v1/rpc/{fn}", args)

def exchange(name, organizer, **kw):
    return rpc("create_exchange", {"p_name": name, "p_budget": kw.get("budget", "$50"), "p_exchange_date": kw.get("date", "2026-12-25"),
        "p_message": kw.get("message", ""), "p_organizer_name": organizer, "p_organizer_email": None, "p_takes_part": True,
        "p_occasion": kw.get("occasion", "christmas"), "p_theme": kw.get("theme", "giftbox")})

# --- seeded, drawn exchange (screens 14 and 15) ---
xmas = exchange("Christmas Gift Exchange 2026", "German Munoz", theme="ornaments",
                message="Hey everyone! Swap is after dinner on the 25th. Make a wishlist so your Santa isn't guessing!")
people = ["Kimberly", "Marcus", "Lena", "Tomás", "Aiko", "Sam", "Noor", "Jules", "Owen", "Bea", "Ravi"]
toks = {n: rpc("join_exchange", {"p_code": xmas["invite_code"], "p_name": n, "p_email": None})["token"] for n in people}
WISHES = [
    ("Bellroy Tokyo Tote", "https://bellroy.com/products/tokyo-tote", "$129.00", None),
    ("Nothing Ear (a) earbuds", "https://www.nothing.tech/products/ear-a", "$99.00", "White please"),
    ("Charlotte hoop earrings", "https://mejuri.com/shop/products/charlotte-hoops", "$78.00", None),
    ("Classic sheet set, queen", "https://www.brooklinen.com/products/classic-core-sheet-set", "$169.00", "Any neutral colour"),
]
for title, url, price, notes in WISHES:
    img = post("/functions/v1/link-preview", {"url": url})["image"]
    rpc("save_wish_item", {"p_token": xmas["token"], "p_id": None, "p_title": title, "p_url": url, "p_price": price, "p_notes": notes, "p_image_url": img})
for n, t in toks.items():
    rpc("save_wish_item", {"p_token": t, "p_id": None, "p_title": f"Cozy wool socks", "p_url": None, "p_price": "$18.00", "p_notes": "Size M", "p_image_url": None})
    rpc("save_wish_item", {"p_token": t, "p_id": None, "p_title": "Canvas tote bag", "p_url": "https://bellroy.com/products/tokyo-tote", "p_price": "$38.00", "p_notes": None,
                           "p_image_url": post("/functions/v1/link-preview", {"url": "https://bellroy.com/products/tokyo-tote"})["image"] if n == "Kimberly" else None})
post("/functions/v1/draw", {"token": xmas["token"]})
for t in toks.values():
    v = rpc("get_my_view", {"p_token": t})
    if v["giftee"]["name"] == "German Munoz":
        rpc("send_message", {"p_token": t, "p_to": "giftee", "p_body": "Hi! Dark or milk chocolate?"})

family = exchange("Munoz Family Hanukkah", "Ana", occasion="hanukkah", theme="snow", budget="$25", date="2026-12-14")
book = exchange("Book Club Swap", "Priya", occasion="newyear", theme="lights", budget="$20", date="2026-12-31",
                message="One book you loved this year, wrapped. Bring it to the party!")
rpc("join_exchange", {"p_code": book["invite_code"], "p_name": "Dev", "p_email": None})
fam_me = rpc("join_exchange", {"p_code": family["invite_code"], "p_name": "German Munoz", "p_email": None})["token"]

saved = [
    {"token": xmas["token"], "name": "Christmas Gift Exchange 2026", "me": "German Munoz", "savedAt": 2},
    {"token": fam_me, "name": "Munoz Family Hanukkah", "me": "German Munoz", "savedAt": 1},
]
SEED = f"""if (!localStorage.getItem('seeded')) {{
  localStorage.setItem('santaclaude:exchanges', {json.dumps(json.dumps(saved))});
  localStorage.setItem('santaclaude:name', 'German Munoz');
  localStorage.setItem('santaclaude:onboarded', '1');
  localStorage.setItem('seeded', '1');
}}"""

SIZES = {"phone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True),
         "desktop": dict(viewport={"width": 1440, "height": 900})}
errors = []
NOTE = "Hey Everyone! We're exchanging gifts the super fun way — secretly! Don't forget to make a Wishlist. It's how you'll score the perfect gift. See ya!"

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for size, opts in SIZES.items():
        def watch(p):
            p.on("console", lambda m: m.type == "error" and errors.append(f"{size} console: {m.text}"))
            p.on("pageerror", lambda e: errors.append(f"{size} pageerror: {e}"))

        def snap(p, name, full=True):
            p.wait_for_load_state("networkidle"); p.wait_for_timeout(450)
            vp = p.viewport_size
            if full and size == "phone":
                # Grow the window to the page height so the fixed tab bar lands at the bottom, as on a phone.
                h = p.evaluate("document.documentElement.scrollHeight")
                if h > vp["height"]: p.set_viewport_size({"width": vp["width"], "height": h}); p.wait_for_timeout(250)
            p.screenshot(path=str(OUT / f"{size}-{name}.png"), full_page=full)
            p.set_viewport_size(vp)
            print("shot", size, name)

        # 1-3 on a fresh device
        c = b.new_context(**opts); p = c.new_page(); watch(p)
        p.goto(BASE + "/"); p.wait_for_url("**/start"); p.wait_for_selector(".splash__actions")
        snap(p, "01-splash", full=False)
        p.get_by_role("button", name="Have a link? Paste it").click(); p.wait_for_selector(".sheet .open-link")
        snap(p, "01b-paste-link", full=False)
        p.keyboard.press("Escape")
        p.get_by_role("link", name="Get Started").click(); p.wait_for_selector("#your-name")
        snap(p, "02-your-name")
        p.get_by_role("button", name="Continue").click(); p.wait_for_selector("#your-name-error"); snap(p, "02b-your-name-empty")
        p.fill("#your-name", "German Munoz"); p.get_by_role("button", name="Continue").click(); p.wait_for_selector(".steps-card")
        snap(p, "03-welcome")
        c.close()

        # 4-13 on German's device
        c = b.new_context(**opts); c.add_init_script(SEED); p = c.new_page(); watch(p)
        p.goto(BASE + "/"); p.wait_for_selector(".hx-row"); snap(p, "04-home")
        p.get_by_role("link", name="Create New Exchange").click(); p.wait_for_selector(".tiles")
        snap(p, "05-occasion")
        nxt = lambda: p.locator(".wizard__foot .btn").click()
        nxt(); p.wait_for_selector("text=Exchange Name"); snap(p, "06-details")
        p.get_by_label("Exchange Name").fill("Studio Secret Santa 2026")
        p.get_by_label("Your email").fill("german.screens@example.com")
        nxt(); p.wait_for_selector(".radio-cards"); snap(p, "07-when-to-draw")
        nxt(); p.wait_for_selector(".add-person")
        for n in ["Test", "Test1", "Test2"]:
            p.fill("#add-person", n); p.locator(".add-person button").click(); p.wait_for_selector(f".people-list__name:has-text('{n}')")
        snap(p, "08-restrictions")
        p.get_by_role("button", name="Keep Test apart from someone").click(); p.wait_for_selector(".sheet")
        snap(p, "08b-restriction-sheet", full=False)
        p.locator(".sheet .row-item", has_text="Test1").click(); p.wait_for_selector(".pair-chips")
        # Inline rename: edit state, duplicate-name error, saved
        p.get_by_role("button", name="Rename German Munoz").click(); p.locator("input.name-edit__input").fill("test")
        p.locator(".name-edit button[aria-label^='Save']").click(); p.wait_for_selector(".name-edit__error")
        snap(p, "08c-rename-duplicate")
        p.locator("input.name-edit__input").fill("German M."); snap(p, "08d-rename-editing")
        p.locator(".name-edit button[aria-label^='Save']").click(); p.wait_for_selector(".people-list__name:has-text('German M.')")
        p.wait_for_selector(".pair-chips:has-text('Test1')"); snap(p, "08e-renamed")
        nxt(); p.wait_for_selector(".note-box"); p.fill(".note-box textarea", NOTE); snap(p, "09-note")
        nxt(); p.wait_for_selector("text=Send Invite via Email"); snap(p, "10-invite")
        p.get_by_role("button", name="Share QR Code").click(); p.wait_for_selector(".qr-sheet img"); snap(p, "10b-qr", full=False)
        p.keyboard.press("Escape")
        nxt(); p.wait_for_selector(".tiles--3"); snap(p, "11-theme")
        nxt(); p.wait_for_url("**/ready/**"); p.wait_for_selector(".ready__facts"); snap(p, "12-all-set")
        p.get_by_role("link", name="View Exchange").click(); p.wait_for_selector(".xcard"); snap(p, "13-exchange-setup")
        new_page = p.url
        for sec in ["manage", "draw", "qr"]:
            p.goto(f"{new_page}/{sec}"); p.wait_for_selector(".xpage__detail .section-stack, .xpage__detail .people-list"); snap(p, f"13{'bcd'[['manage','draw','qr'].index(sec)]}-exchange-{sec}")

        # 14-15 on the drawn exchange
        p.goto(f"{BASE}/p/{toks['Kimberly']}/people"); p.wait_for_selector(".people-list")
        p.get_by_role("button", name="Rename Kimberly").click(); p.locator("input.name-edit__input").fill("Kimberly Chen")
        snap(p, "14d-personal-rename-after-draw")
        p.locator(".name-edit button[aria-label^='Save']").click(); p.wait_for_selector(".people-list__name:has-text('Kimberly Chen')")
        rpc("rename_person", {"p_token": toks["Kimberly"], "p_id": rpc("get_my_view", {"p_token": toks["Kimberly"]})["me"]["id"], "p_name": "Kimberly"})
        p.goto(f"{BASE}/p/{xmas['token']}"); p.wait_for_selector(".xcard"); snap(p, "14-exchange-drawn")
        # Visiting Kimberly's private page saved her token. Restore the organizer's device fixture.
        p.evaluate("""token => {
            const key = 'santaclaude:exchanges';
            const exchanges = JSON.parse(localStorage.getItem(key) || '[]');
            localStorage.setItem(key, JSON.stringify(exchanges.filter(exchange => exchange.token !== token)));
        }""", toks["Kimberly"])
        p.goto(f"{BASE}/p/{xmas['token']}/match"); p.wait_for_selector(".tag__card"); p.locator(".tag__card").click(); p.wait_for_timeout(1300)
        snap(p, "14b-my-match")
        p.goto(f"{BASE}/p/{xmas['token']}/chat"); p.wait_for_selector(".seg"); p.get_by_role("tab", name="From your Santa").click(); snap(p, "14c-chat")
        p.goto(f"{BASE}/wishes#{xmas['token']}"); p.wait_for_selector(".wish-row"); snap(p, "15-wishlist")
        p.locator(".wishlist-page__add").click(); p.wait_for_selector(".sheet"); snap(p, "15b-add-item", full=False)
        p.keyboard.press("Escape")
        p.get_by_role("tab", name="Gift Ideas").click(); p.wait_for_selector(".gg-picks .gg-card"); snap(p, "15c-gift-ideas")
        for name, path, sel in [("16-exchanges", "/exchanges", ".x-card"), ("17-people", "/people", ".people-list"), ("18-settings", "/settings", ".settings"),
                                ("19-join", f"/join/{book['invite_code']}", ".invite-head")]:
            p.goto(BASE + path); p.wait_for_selector(sel); snap(p, name)

        # 20: Gift Guide (Amazon affiliate page)
        p.goto(BASE + "/gifts"); p.wait_for_selector(".gg-grid .gg-card"); snap(p, "20-gift-guide", full=False)
        snap(p, "20a-gift-guide-full")
        p.get_by_role("button", name="$25 & Under").click(); p.wait_for_timeout(700); snap(p, "20b-guide-under-25", full=False)
        p.get_by_role("button", name="Kids", exact=True).click(); p.wait_for_timeout(500); snap(p, "20c-guide-kids-under-25", full=False)
        p.goto(BASE + "/gifts"); p.wait_for_selector(".gg-grid .gg-card")
        p.fill(".gg-search input", "headphones"); p.wait_for_timeout(500); snap(p, "20d-guide-search", full=False)
        p.get_by_role("button", name="Read more").click(); p.wait_for_selector(".sheet"); snap(p, "20e-guide-disclosure", full=False)
        p.keyboard.press("Escape")
        p.locator(".gg-grid .gg-card .gg-wish").first.click(); p.wait_for_selector(".sheet .gg-pick__row"); snap(p, "20f-guide-pick-wishlist", full=False)
        target = {"phone": ("Munoz Family Hanukkah", fam_me), "desktop": ("Christmas Gift Exchange 2026", xmas["token"])}[size]
        p.locator(".sheet .gg-pick__row", has_text=target[0]).click(); p.wait_for_selector(".toast:has-text('Added')", timeout=15000)
        snap(p, "20g-guide-added", full=False)
        p.goto(f"{BASE}/wishes#{target[1]}"); p.wait_for_selector(".wish-row:has-text('AirPods Pro')"); snap(p, "20h-wishlist-with-guide-item")
        c.close()
    b.close()

print("ERRORS:", errors or "none")
sys.exit(1 if errors else 0)

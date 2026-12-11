"""Horizontal-overflow check for My Wishlist and the other main pages, with a MOCKED backend.

Usage: python3 scripts/wishlist_overflow_check.py BASE_URL [OUT_DIR]

State: two exchanges with long names ("Family Gift Exchange 2026", "Gift Exchange 2026"),
a private Personal list with 2 items that aren't on the exchange list, and an empty exchange
list, so the carry-over prompt with its long red button shows. Every Supabase call is mocked
or aborted; nothing touches production and no message is sent.

Checks document.documentElement.scrollWidth <= clientWidth on WebKit (Safari engine) and
Chromium at 320, 375, 390, 393 and 1440 px wide. Exits 1 on overflow, except the known
separate 320 px Gift Guide card-button overflow (/gifts and the Gift Ideas tab), which is
reported as KNOWN.
"""
import hashlib, json, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/")
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else None
if OUT: OUT.mkdir(parents=True, exist_ok=True)
TOK_A, TOK_B = "FamilyExchangeTokenA12345", "GiftExchangeTokenB1234567"

def device_key(token):  # mirrors deviceKey() in src/lib/saved.ts
    h = 0x811C9DC5
    for ch in token:
        h ^= ord(ch); h = (h * 0x01000193) & 0xFFFFFFFF
    def b36(n):
        digits, out = "0123456789abcdefghijklmnopqrstuvwxyz", ""
        while n:
            out = digits[n % 36] + out; n //= 36
        return out or "0"
    return "santaclo:device-exchange:" + b36(h) + b36(len(token))

def view(name):
    return {
        "exchange": {"name": name, "budget": "$50", "exchange_date": "2026-12-24", "message": None, "status": "open",
                     "drawn_at": None, "invite_code": None, "organizer_name": "Org Test", "occasion": "christmas",
                     "theme": "snow", "draw_at": None},
        "me": {"id": "me", "name": "Robin Test", "photo": None, "email": None, "is_organizer": False, "takes_part": True},
        "participants": [{"id": "me", "name": "Robin Test", "is_organizer": False, "takes_part": True, "wish_count": 0},
                         {"id": "o", "name": "Org Test", "is_organizer": True, "takes_part": True, "wish_count": 1}],
        "my_wishlist": [], "exclusions": None, "giftee": None, "santa": None}

VIEWS = {TOK_A: view("Family Gift Exchange 2026"), TOK_B: view("Gift Exchange 2026")}
PERSONAL = [{"id": "p1", "title": "Echo Dot (5th gen) smart speaker", "url": None, "price": "$49", "notes": None, "image_url": None},
            {"id": "p2", "title": "Fire TV Stick 4K Max", "url": None, "price": "$39", "notes": None, "image_url": None}]

def init_script():
    js = "localStorage.setItem('santaclaude:name','Robin Test');localStorage.setItem('santaclaude:onboarded','1');"
    for i, (t, v) in enumerate(VIEWS.items()):
        row = {"token": t, "name": v["exchange"]["name"], "me": "Robin Test", "savedAt": 1000 - i}
        js += f"localStorage.setItem({json.dumps(device_key(t))},{json.dumps(json.dumps(row))});"
    return js + f"localStorage.setItem('santaclo:personal:guest',{json.dumps(json.dumps(PERSONAL))});"

def mock(route):
    url = urlsplit(route.request.url)
    if url.hostname in ("localhost", "127.0.0.1", "santaclo.app", "www.santaclo.app"):
        return route.continue_()
    if url.path.startswith("/rest/v1/rpc/"):
        headers = {"access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "*"}
        if route.request.method == "OPTIONS":
            return route.fulfill(status=204, headers=headers)
        fn = url.path.rsplit("/", 1)[-1]
        args = route.request.post_data_json or {}
        tok = args.get("p_token")
        if fn in ("get_my_view_snapshot", "get_my_view") and tok in VIEWS:
            v = VIEWS[tok]
            if fn == "get_my_view":
                return route.fulfill(headers=headers, json=v)
            rev = hashlib.sha256(json.dumps([tok, v], sort_keys=True).encode()).hexdigest()
            if args.get("p_revision") == rev:
                return route.fulfill(headers=headers, json={"kind": "unchanged", "revision": rev})
            return route.fulfill(headers=headers, json={"kind": "full", "revision": rev, "view": v})
        return route.fulfill(headers=headers, json=None)
    return route.abort()

SIZES = [(320, 568), (375, 667), (390, 844), (393, 852), (1440, 900)]
PAGES = [("wishes", "/wishes", None), ("wishes-personal", "/wishes", "Personal (private)"),
         ("wishes-ideas", "/wishes?tab=ideas", None), ("home", "/home", None), ("gifts", "/gifts", None),
         ("exchange", f"/p/{TOK_A}", None)]
KNOWN_320 = {"wishes-ideas", "gifts"}

failures, known = [], []
with sync_playwright() as pw:
    for engine in ("webkit", "chromium"):
        b = getattr(pw, engine).launch()
        for w, h in SIZES:
            opts = dict(viewport={"width": w, "height": h}, service_workers="block", reduced_motion="reduce")
            if w < 960: opts.update(device_scale_factor=2, is_mobile=True, has_touch=True)
            c = b.new_context(**opts)
            c.add_init_script(init_script())
            c.route("**/*", mock)
            p = c.new_page()
            for name, path, click in PAGES:
                p.goto(BASE + path); p.wait_for_load_state("networkidle"); p.wait_for_timeout(1200)
                if click:
                    p.get_by_role("radio", name=click).click(); p.wait_for_timeout(600)
                if name in ("wishes", "exchange"):
                    assert p.locator(".carry-over").count() == 1, f"{name}: carry-over prompt not shown"
                sw, cw = p.evaluate("[document.documentElement.scrollWidth, document.documentElement.clientWidth]")
                status = "ok" if sw <= cw else ("KNOWN" if w == 320 and name in KNOWN_320 else "OVERFLOW")
                print(f"{engine:8s} {name:16s} @{w:<5d} scrollWidth={sw} clientWidth={cw} {status}")
                if status == "OVERFLOW": failures.append(f"{engine} {name} @{w}: {sw} > {cw}")
                if status == "KNOWN": known.append(f"{engine} {name} @{w}: {sw} > {cw}")
                if OUT and (name.startswith("wishes") or w in (390, 1440)):
                    p.screenshot(path=str(OUT / f"{engine}-{name}-{w}.png"))
            c.close()
        b.close()
for k in known: print("KNOWN (separate Gift Guide issue at 320):", k)
if failures:
    print("FAIL horizontal overflow:"); [print("  " + f) for f in failures]; sys.exit(1)
print("PASS: no horizontal overflow on /wishes, /home, /gifts or the exchange page (except known 320px Gift Guide)")

"""Guest reopens the app: is their exchange still there, and can stranded private items reach Santa?

Usage: python3 scripts/wishlist_reopen_repro.py BASE_URL OUT_DIR

Backend is MOCKED (every Supabase RPC intercepted; nothing written to production, nothing sent).
Phone = webkit with an iPhone Safari UA, desktop = chromium.
"""
import json, re, sys, uuid
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1].rstrip("/")
OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
PERSONAL = [{"id": f"p{i}", "title": t, "url": None, "price": pr, "notes": None, "image_url": None}
            for i, (t, pr) in enumerate([("Go 4 portable Bluetooth speaker", "$34~"), ("Cozy socks", "$12"), ("Hot sauce sampler", "$25"), ("Puzzle 1000 pieces", "$18")])]

def run(pw, label, bt, size):
    token = "T" + uuid.uuid4().hex
    st = {"wishes": [], "saves": 0}
    view = {"exchange": {"name": "Office Santa", "budget": "$50", "exchange_date": None, "message": None, "status": "drawn",
                         "drawn_at": "2026-12-10T00:00:00Z", "invite_code": None, "organizer_name": "Org", "occasion": "christmas", "theme": "snow", "draw_at": None},
            "me": {"id": "me", "name": "Robin Test", "photo": None, "email": None, "is_organizer": False, "takes_part": True},
            "participants": [dict(id=i, name=n, is_organizer=i == "o", takes_part=True, wish_count=0) for i, n in [("me", "Robin Test"), ("o", "Org"), ("s", "Sam")]],
            "my_wishlist": [], "exclusions": None, "giftee": {"name": "Sam", "photo": None, "wishlist": [], "thread": []}, "santa": {"thread": []}}
    b = bt.launch(); c = b.new_context(**size, service_workers="block")
    c.add_init_script("""localStorage.setItem('santaclaude:name','Robin Test');localStorage.setItem('santaclaude:onboarded','1');
      if(!localStorage.getItem('santaclo:seeded')){localStorage.setItem('santaclo:seeded','1');localStorage.setItem('santaclo:personal:guest',%s);}""" % json.dumps(json.dumps(PERSONAL)))
    def handle(route):
        req = route.request; fn = req.url.split("/rpc/")[-1].split("?")[0] if "/rpc/" in req.url else None
        a = json.loads(req.post_data or "{}") if req.method == "POST" else {}
        if fn in ("get_my_view_snapshot", "get_my_view"):
            if a.get("p_token") != token: return route.fulfill(status=200, content_type="application/json", body=json.dumps({"kind": "missing"} if fn.endswith("snapshot") else None))
            view["my_wishlist"] = list(st["wishes"])
            body = {"kind": "full", "revision": (uuid.uuid4().hex * 2)[:64], "view": view} if fn.endswith("snapshot") else view
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(body))
        if fn == "save_wish_item":
            st["saves"] += 1; wid = str(uuid.uuid4())
            st["wishes"].append(dict(id=wid, title=a["p_title"], url=a.get("p_url") or None, price=a.get("p_price") or None, notes=a.get("p_notes") or None, image_url=a.get("p_image_url")))
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"id": wid}))
        if fn == "guide_gifts": return route.continue_()
        return route.abort()
    c.route(re.compile(r".*supabase\.co/.*"), handle)
    res = {}
    shot = lambda p, n, full=True: p.screenshot(path=str(OUT / f"{label}-{n}.png"), full_page=full)
    p = c.new_page()
    # 1. What German's user saw: no exchange on the device, 4 private items.
    p.goto(f"{BASE}/wishes"); p.wait_for_load_state("networkidle"); p.wait_for_timeout(800)
    shot(p, "1-empty-state")
    p.get_by_role("button", name="Open my exchange").click()
    expect(p.get_by_label("Paste your private or invite link")).to_be_visible()
    res["inline_lost_link"] = p.get_by_role("button", name=re.compile("Lost your link")).count() > 0
    shot(p, "2-inline-paste")
    p.get_by_label("Paste your private or invite link").fill(f"{BASE}/p/{token}")
    p.get_by_role("button", name="Open", exact=True).click()
    p.wait_for_url(re.compile(r"/p/")); p.wait_for_timeout(1500)
    prompt = p.get_by_role("button", name=re.compile(r"^Add these 4 items to your Office Santa list"))
    res["prompt_on_exchange_page"] = prompt.count() > 0
    shot(p, "3-exchange-page-prompt")
    # 2. Close the app and reopen it from the home screen (new page, same device storage).
    p.close(); p = c.new_page()
    p.goto(f"{BASE}/"); p.wait_for_timeout(800)
    p.goto(f"{BASE}/home"); p.wait_for_load_state("networkidle"); p.wait_for_timeout(1200)
    res["home_lists_exchange"] = p.locator(".hx-row", has_text="Office Santa").count() > 0
    shot(p, "4-reopen-home")
    p.locator("a[href='/wishes']:visible").first.click(); p.wait_for_timeout(1500)
    res["wishlist_default"] = p.locator(".pick-row [role=radio][aria-checked=true]").first.inner_text()
    shot(p, "5-reopen-wishlist-exchange-still-there")
    # 3. One tap moves (copies) the stranded items.
    p.get_by_role("button", name=re.compile(r"^Add these 4 items to your Office Santa list")).click()
    p.wait_for_timeout(2500)
    res["saves"] = st["saves"]; res["santa_sees"] = [w["title"] for w in st["wishes"]]
    res["prompt_gone"] = p.get_by_role("button", name=re.compile(r"^Add these")).count() == 0
    shot(p, "6-after-move-items")
    p.get_by_role("radio", name="Personal (private)").click(); p.wait_for_timeout(500)
    res["personal_still_has"] = p.locator(".wish-row__title").count()
    # 4. Gift Guide picker after reopening.
    p.locator("a[href='/gifts']:visible").first.click(); p.wait_for_timeout(1500)
    p.locator(".gg-wish").first.click(); p.wait_for_timeout(500)
    res["guide_first_row"] = p.locator(".gg-pick__row").first.inner_text().split("\n")[0]
    shot(p, "7-reopen-guide-picker", full=False)
    p.keyboard.press("Escape")
    # 5. Token never in any storage key or in a URL we created.
    res["token_in_storage_key"] = p.evaluate("(t) => Object.keys(localStorage).some(k => k.includes(t))", token)
    # 6. Forget this device (Settings) -> exchange gone after reopening.
    p.goto(f"{BASE}/settings"); p.wait_for_timeout(800)
    p.once("dialog", lambda d: d.accept())
    p.get_by_role("button", name="Forget this device").click(); p.wait_for_timeout(500)
    shot(p, "8-settings-forgot")
    p.close(); p = c.new_page(); p.goto(f"{BASE}/home"); p.wait_for_load_state("networkidle"); p.wait_for_timeout(1000)
    res["after_forget_home_rows"] = p.locator(".hx-row").count()
    b.close()
    return res

PHONE = dict(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True,
             user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1")
DESK = dict(viewport={"width": 1440, "height": 900})
with sync_playwright() as pw:
    out = {"phone": run(pw, "phone", pw.webkit, PHONE), "desktop": run(pw, "desktop", pw.chromium, DESK)}
print(json.dumps(out, indent=1))
ok = all(r["inline_lost_link"] and r["prompt_on_exchange_page"] and r["home_lists_exchange"] and r["wishlist_default"] == "Office Santa"
         and r["saves"] == 4 and r["prompt_gone"] and r["personal_still_has"] == 4 and r["guide_first_row"] == "Office Santa"
         and not r["token_in_storage_key"] and r["after_forget_home_rows"] == 0 for r in out.values())
print("PASS" if ok else "FAIL"); sys.exit(0 if ok else 1)

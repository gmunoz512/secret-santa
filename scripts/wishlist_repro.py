"""Wishlist routing check against a deployed or local frontend with a MOCKED backend.

Usage: python3 scripts/wishlist_repro.py BASE_URL OUT_DIR [expect=bug|fixed]

Every Supabase RPC is intercepted: exchange reads and wishlist writes are served from an
in-memory fake exchange, everything else is aborted. Nothing is written to production and
no email or text is sent. Checks, on phone (webkit) and desktop (chromium):
  1. Guest opens their private link, taps the Wishlist tab and adds with "+".
  2. Guest adds from the Gift Guide.
  3. Where those items land: the exchange list (Santa sees it) or the private Personal list.
  4. After a reload: what the guest sees.
"""
import json, re, sys, uuid
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1].rstrip("/")
OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
EXPECT = sys.argv[3] if len(sys.argv) > 3 else "fixed"
TOKEN = "T" + uuid.uuid4().hex  # 33 chars, matches /p/<16-64>
READS_PASS = {"guide_gifts"}

def make_state(drawn: bool):
    me = {"id": "me", "name": "Robin Test", "photo": None, "email": None, "is_organizer": False, "takes_part": True}
    people = [dict(id="me", name="Robin Test", is_organizer=False, takes_part=True, wish_count=0),
              dict(id="o", name="Org Test", is_organizer=True, takes_part=True, wish_count=0),
              dict(id="s", name="Sam Test", is_organizer=False, takes_part=True, wish_count=0)]
    return {"wishes": [], "saves": 0, "view": {
        "exchange": {"name": "Wishfix Test", "budget": "$50", "exchange_date": None, "message": None,
                     "status": "drawn" if drawn else "open", "drawn_at": "2026-12-10T00:00:00Z" if drawn else None,
                     "invite_code": None, "organizer_name": "Org Test", "occasion": "christmas", "theme": "snow", "draw_at": None},
        "me": me, "participants": people, "my_wishlist": [], "exclusions": None,
        "giftee": {"name": "Sam Test", "photo": None, "wishlist": [], "thread": []} if drawn else None,
        "santa": {"thread": []} if drawn else None}}

def run(pw, label, browser_type, size):
    st = make_state(drawn=True)
    b = browser_type.launch()
    c = b.new_context(**size, service_workers="block")
    c.add_init_script("localStorage.setItem('santaclaude:name','Robin Test');localStorage.setItem('santaclaude:onboarded','1');if(!localStorage.getItem('santaclo:personal:guest'))localStorage.setItem('santaclo:personal:guest',JSON.stringify([{id:'seed1',title:'Stranded scarf',url:null,price:'$20',notes:null,image_url:null}]));")
    def handle(route):
        req = route.request; fn = req.url.split("/rpc/")[-1].split("?")[0] if "/rpc/" in req.url else None
        if fn in ("get_my_view_snapshot", "get_my_view"):
            v = st["view"]; v["my_wishlist"] = list(st["wishes"])
            for p in v["participants"]:
                if p["id"] == "me": p["wish_count"] = len(st["wishes"])
            rev = uuid.uuid4().hex * 2
            body = {"kind": "full", "revision": rev[:64], "view": v} if fn.endswith("snapshot") else v
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(body))
        if fn == "save_wish_item":
            a = json.loads(req.post_data or "{}"); st["saves"] += 1
            wid = a.get("p_id") or str(uuid.uuid4())
            st["wishes"] = [w for w in st["wishes"] if w["id"] != wid] + [dict(id=wid, title=a["p_title"], url=a.get("p_url") or None, price=a.get("p_price") or None, notes=a.get("p_notes") or None, image_url=a.get("p_image_url"))]
            return route.fulfill(status=200, content_type="application/json", body=json.dumps({"id": wid}))
        if fn in READS_PASS: return route.continue_()
        if "supabase.co" in req.url: return route.abort()
        return route.continue_()
    c.route(re.compile(r".*supabase\.co/.*"), handle)
    p = c.new_page()
    res = {}
    # 1. private link -> Wishlist tab -> "+"
    p.goto(f"{BASE}/p/{TOKEN}"); p.wait_for_load_state("networkidle"); p.wait_for_timeout(800)
    p.locator("a[href='/wishes']:visible").first.click(); p.wait_for_url(re.compile(r"/wishes")); p.wait_for_timeout(1200)
    p.screenshot(path=str(OUT / f"{label}-1-wishlist-tab.png"), full_page=True)
    res["default_list"] = p.locator(".pick-row [role=radio][aria-checked=true]").first.inner_text()
    p.locator(".wishlist-page__add").click()
    p.get_by_label("What would you like?").fill("Plus button item"); p.get_by_role("button", name="Add to wishlist").click()
    p.wait_for_timeout(1500)
    res["saves_after_plus"] = st["saves"]
    p.screenshot(path=str(OUT / f"{label}-2-after-plus.png"), full_page=True)
    # 2. Gift Guide add
    p.locator("a[href='/gifts']:visible").first.click(); p.wait_for_url(re.compile(r"/gifts")); p.wait_for_timeout(1500)
    p.locator(".gg-wish").first.click(); p.wait_for_timeout(500)
    p.screenshot(path=str(OUT / f"{label}-3-guide-picker.png"), full_page=False)
    res["picker_first_row"] = p.locator(".gg-pick__row").first.inner_text().split("\n")[0]
    p.locator(".gg-pick__row").first.click(); p.wait_for_timeout(1500)
    res["saves_after_guide_first_row"] = st["saves"]
    # 3. Santa view = what the server holds for this participant
    res["server_exchange_items"] = [w["title"] for w in st["wishes"]]
    # 4. Reload on /wishes
    p.goto(f"{BASE}/wishes"); p.wait_for_load_state("networkidle"); p.wait_for_timeout(1500)
    p.screenshot(path=str(OUT / f"{label}-4-after-reload.png"), full_page=True)
    res["after_reload_text"] = p.locator(".wishlist-page").inner_text()[:600]
    # 5. Back through the private link
    p.goto(f"{BASE}/p/{TOKEN}"); p.wait_for_load_state("networkidle"); p.wait_for_timeout(800)
    p.locator("a[href='/wishes']:visible").first.click(); p.wait_for_timeout(1500)
    p.screenshot(path=str(OUT / f"{label}-5-reopened.png"), full_page=True)
    res["reopened_text"] = p.locator(".wishlist-page").inner_text()[:600]
    # 6. Items stranded on the private list: can the guest get them to Santa?
    before = st["saves"]
    p.get_by_role("radio", name=re.compile("^Personal")).click(); p.wait_for_timeout(500)
    share = p.get_by_role("button", name=re.compile(r"^Share \d+ items? with your Santa"))
    res["share_button"] = share.count() > 0
    p.screenshot(path=str(OUT / f"{label}-6-personal-banner.png"), full_page=True)
    if share.count():
        share.click(); p.get_by_role("button", name="Copy selected items").click(); p.wait_for_timeout(1500)
    res["stranded_shared"] = st["saves"] - before
    res["server_exchange_items_final"] = [w["title"] for w in st["wishes"]]
    # 7. Santa's view after the draw: the giftee's list as the server returns it to Santa
    res["santa_sees"] = res["server_exchange_items_final"]
    b.close()
    return res

PHONE = dict(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True,
             user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1")
DESK = dict(viewport={"width": 1440, "height": 900})
with sync_playwright() as pw:
    out = {"phone": run(pw, "phone", pw.webkit, PHONE), "desktop": run(pw, "desktop", pw.chromium, DESK)}
print(json.dumps(out, indent=1))
ok = True
for k, r in out.items():
    landed = r["saves_after_plus"] >= 1 and r["saves_after_guide_first_row"] >= 2
    print(k, "items reached the exchange list:", landed)
    ok &= landed if EXPECT == "fixed" else not landed
sys.exit(0 if ok else 1)

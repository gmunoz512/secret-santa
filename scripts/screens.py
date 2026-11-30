"""Screenshot every main screen at phone (390x844) and desktop (1440x900).

Usage: python3 scripts/screens.py <base_url> <out_dir>
Seeds a throwaway "The Office Secret Santa" group (12 fake people) through the
public API, saves it on the browser "device", and captures each route.
"""
import json, sys, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/")
OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
URL = "https://gqpglwvsmyevtdnsvtwi.supabase.co"
KEY = "sb_publishable_sT78yM15O2onT6uJ0Ow_TA_hCullxy_"

def rpc(fn, args):
    req = urllib.request.Request(f"{URL}/rest/v1/rpc/{fn}", json.dumps(args).encode(),
                                 {"apikey": KEY, "Content-Type": "application/json"})
    return json.loads(urllib.request.urlopen(req).read() or "null")

def draw(token):
    req = urllib.request.Request(f"{URL}/functions/v1/draw", json.dumps({"token": token}).encode(),
                                 {"apikey": KEY, "Content-Type": "application/json"})
    return json.loads(urllib.request.urlopen(req).read())

office = rpc("create_exchange", {"p_name": "The Office Secret Santa", "p_budget": "$25", "p_exchange_date": "2026-12-18",
    "p_message": "A little holiday cheer for the team ✨", "p_organizer_name": "German Munoz", "p_organizer_email": None, "p_takes_part": True})
names = ["Priya", "Marcus", "Lena", "Tomás", "Aiko", "Sam", "Noor", "Jules", "Owen", "Bea", "Ravi"]
tokens = {n: rpc("join_exchange", {"p_code": office["invite_code"], "p_name": n, "p_email": None})["token"] for n in names}
rpc("save_wish_item", {"p_token": office["token"], "p_id": None, "p_title": "Pour-over coffee kettle", "p_url": "https://www.example.com/kettle", "p_price": "$24", "p_notes": "Gooseneck, any colour"})
rpc("save_wish_item", {"p_token": office["token"], "p_id": None, "p_title": "A good mystery novel", "p_url": None, "p_price": None, "p_notes": "Already read all Agatha Christie"})

family = rpc("create_exchange", {"p_name": "Munoz family Christmas", "p_budget": "$40", "p_exchange_date": "2026-12-24",
    "p_message": "Swap after dinner on the 24th", "p_organizer_name": "Ana", "p_organizer_email": None, "p_takes_part": True})
fam_me = rpc("join_exchange", {"p_code": family["invite_code"], "p_name": "German Munoz", "p_email": None})["token"]
others = [family["token"]]
for n in ["Ben", "Cy"]:
    t = rpc("join_exchange", {"p_code": family["invite_code"], "p_name": n, "p_email": None})["token"]
    rpc("save_wish_item", {"p_token": t, "p_id": None, "p_title": f"Wool socks for {n}", "p_url": None, "p_price": "$18", "p_notes": None})
    others.append(t)
draw(family["token"])
# Whoever drew German asks him a question, so the bell shows a new message.
for t in others:
    v = rpc("get_my_view", {"p_token": t})
    if v["giftee"]["name"] == "German Munoz":
        rpc("send_message", {"p_token": t, "p_to": "giftee", "p_body": "Hi! Dark or milk chocolate?"})

saved = [
    {"token": office["token"], "name": "The Office Secret Santa", "me": "German Munoz", "savedAt": 2},
    {"token": fam_me, "name": "Munoz family Christmas", "me": "German Munoz", "savedAt": 1},
]
init = f"localStorage.setItem('santaclaude:exchanges', {json.dumps(json.dumps(saved))}); localStorage.setItem('santaclaude:name', 'German Munoz');"

SIZES = {"phone": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True),
         "desktop": dict(viewport={"width": 1440, "height": 900})}
errors = []

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for size, opts in SIZES.items():
        c = b.new_context(**opts)
        c.add_init_script(init)
        p = c.new_page()
        p.on("console", lambda m: m.type == "error" and errors.append(f"{size} console: {m.text}"))
        p.on("pageerror", lambda e: errors.append(f"{size} pageerror: {e}"))

        def shot(name, path, full=True, wait=".content"):
            p.goto(BASE + path); p.wait_for_selector(wait); p.wait_for_load_state("networkidle"); p.wait_for_timeout(500)
            p.screenshot(path=str(OUT / f"{size}-{name}.png"), full_page=full)
            print("shot", size, name)

        shot("home", "/", wait=".group-card")
        p.screenshot(path=str(OUT / f"{size}-home-viewport.png"))
        shot("groups", "/groups", wait=".group-card")
        shot("wishes", "/wishes", wait=".wish-group")
        shot("settings", "/settings")
        shot("ideas", "/ideas")
        shot("new-group", "/new")
        shot("join", f"/join/{office['invite_code']}", wait=".join")
        shot("group-organize", f"/p/{office['token']}", wait=".organize")
        shot("group-match-sealed", f"/p/{fam_me}?tab=match", wait=".tag__card", full=False)
        p.locator(".tag__card").click(); p.wait_for_timeout(1300)
        p.screenshot(path=str(OUT / f"{size}-group-match-revealed.png"), full_page=True); print("shot", size, "match-revealed")
        shot("not-found", "/p/doesnotexist0000000000", wait=".empty-state")
        # bell + avatar menus
        p.goto(BASE + "/"); p.wait_for_selector(".group-card")
        p.locator(".bell .popover__trigger").click(); p.wait_for_timeout(200)
        p.screenshot(path=str(OUT / f"{size}-bell-menu.png")); print("shot", size, "bell")
        c.close()
    # empty home on a fresh device
    for size, opts in SIZES.items():
        c = b.new_context(**opts); p = c.new_page()
        p.goto(BASE + "/"); p.wait_for_selector(".empty-card"); p.wait_for_timeout(400)
        p.screenshot(path=str(OUT / f"{size}-home-empty.png"), full_page=True); print("shot", size, "home-empty")
        c.close()
    b.close()

print("ERRORS:", errors or "none")
sys.exit(1 if errors else 0)

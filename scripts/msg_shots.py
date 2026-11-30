"""Screenshots of the messaging screens (contact picker, delivery status, lost link).

Usage: python3 scripts/msg_shots.py <base_url> <out_dir>
Uses example.com emails and 555-01xx numbers only; nothing real is ever sent.
Exits non-zero on console errors.
"""
import re, json, random, sys, time, urllib.error, urllib.request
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
        except urllib.error.URLError as e:
            if isinstance(e, urllib.error.HTTPError) or i == tries - 1: raise
            time.sleep(1.5)
rpc = lambda fn, a: post(f"/rest/v1/rpc/{fn}", a)
n = random.randint(10, 99)

def seed(drawn):
    o = rpc("create_exchange", {"p_name": "Office Party 2026" if drawn else "Friendsgiving Swap", "p_budget": "$30", "p_exchange_date": "2026-12-18",
        "p_message": "", "p_organizer_name": "German Munoz", "p_organizer_email": None, "p_takes_part": True,
        "p_occasion": "christmas", "p_theme": "lights", "p_contact_kind": "email", "p_contact": f"german{n}@example.com"})
    for name, kind, c in [("Kimberly", "sms", f"+1555555010{n % 10}"), ("Marcus", "email", f"marcus{n}@example.com"), ("Lena", None, None)]:
        rpc("join_exchange", {"p_code": o["invite_code"], "p_name": name, "p_contact_kind": kind, "p_contact": c})
    rpc("add_person", {"p_token": o["token"], "p_name": "Tomás Rivera", "p_contact_kind": "email", "p_contact": f"tomas{n}@example.com"})
    rpc("add_person", {"p_token": o["token"], "p_name": "Aiko", "p_contact_kind": None, "p_contact": None})
    if drawn: post("/functions/v1/draw", {"token": o["token"]})
    post("/functions/v1/notify", {})
    return o

drawn = seed(True)
open_x = seed(False)
errors = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for size, vp in [("phone", {"width": 390, "height": 844}), ("desktop", {"width": 1440, "height": 900})]:
        ctx = b.new_context(viewport=vp, device_scale_factor=2 if size == "phone" else 1)
        p = ctx.new_page()
        p.on("console", lambda m: m.type == "error" and errors.append(f"{size}: {m.text}"))
        p.on("pageerror", lambda e: errors.append(f"{size}: {e}"))
        def snap(name, full=True):
            p.wait_for_timeout(700)
            over = p.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            if over > 1: errors.append(f"{size} {name}: page is {over}px wider than the screen")
            p.screenshot(path=str(OUT / f"{size}-{name}.png"), full_page=full)

        p.goto(f"{BASE}/join/{open_x['invite_code']}"); p.wait_for_selector(".contact-field")
        p.get_by_label("Your name").fill("Priya")
        p.get_by_label("Your email").fill("priya@example")
        p.get_by_role("button", name="Join exchange").click(); p.wait_for_selector(".error-note")
        snap("30-join-email-error")
        p.get_by_role("radio", name="Text message").click()
        p.get_by_label("Your mobile number").fill("(555) 201-4477")
        snap("31-join-text")
        p.get_by_label("Country").select_option("GB")
        snap("31b-join-text-uk")

        p.goto(f"{BASE}/p/{open_x['token']}/manage"); p.wait_for_selector(".people-list .dpill"); p.wait_for_selector(".send-banner")
        snap("32-manage-delivery")
        p.get_by_role("button", name="+ Add their email or phone").click()
        p.locator("#manage-add").fill("Noor")
        snap("32b-manage-add-contact")
        p.get_by_role("button", name=re.compile("^How Tomás Rivera gets")).click(); p.wait_for_selector(".person-contact")
        snap("33-person-contact-pending", False)
        p.keyboard.press("Escape")
        p.goto(f"{BASE}/p/{drawn['token']}/manage"); p.wait_for_selector(".people-list .dpill")
        snap("34-manage-after-draw")
        p.get_by_role("button", name=re.compile("^How Kimberly gets")).click(); p.wait_for_selector(".person-contact")
        snap("34b-person-contact-joined", False)
        p.keyboard.press("Escape")

        p.goto(f"{BASE}/quick"); p.wait_for_selector(".contact-field"); snap("35-quick-start")
        p.goto(f"{BASE}/"); 
        p.evaluate("localStorage.clear()"); p.goto(f"{BASE}/")
        lost = p.locator(".splash__lost")
        if lost.count():
            lost.click(); p.wait_for_selector(".lost-link"); snap("36-splash-lost", False)
            p.get_by_label("Your email").fill(f"nobody{random.randint(1000,9999)}@example.com")
            p.get_by_role("button", name="Send my links").click(); p.wait_for_selector(".lost-link__done"); snap("36b-lost-sent", False)
        else:
            errors.append(f"{size}: no splash lost-link button")
        p.goto(f"{BASE}/exchanges"); p.wait_for_selector(".open-link__lost"); p.locator(".open-link__lost").first.click(); p.wait_for_selector(".lost-link"); snap("37-paste-lost")
        ctx.close()
    b.close()
print(json.dumps({"drawn": drawn["token"], "open": open_x["token"], "errors": errors}, indent=1))
sys.exit(1 if errors else 0)

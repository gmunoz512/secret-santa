"""Full user-flow check in real browsers (phone + desktop).

Usage: python3 scripts/e2e_flow.py <base_url> <out_dir>
Creates an exchange, joins 3 people, adds wishlist items and an exclusion,
draws names, reveals a match, and exchanges anonymous messages. Saves
screenshots of each key screen at 390x844 (phone) and 1440x900 (desktop).
"""
import re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1].rstrip("/")
OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
PHONE = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
DESK = dict(viewport={"width": 1440, "height": 900})
errors = []

def ctx(browser, size):
    c = browser.new_context(**size)
    c.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE)
    p = c.new_page()
    p.on("console", lambda m: m.type == "error" and errors.append(f"console: {m.text}"))
    p.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    return p

def shot(page, name, full=True):
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / f"{name}.png"), full_page=full)
    print("shot", name)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    stamp = time.strftime("%H%M%S")

    # Organizer on desktop
    org = ctx(b, DESK)
    org.goto(BASE + "/"); shot(org, "desktop-01-home")
    org.get_by_role("link", name="Start an exchange").click()
    org.get_by_label("Name", exact=True).fill(f"Munoz family Christmas {stamp}")
    org.get_by_label("Budget").fill("$40")
    org.get_by_label("Gift swap day").fill("2026-12-24")
    org.get_by_label("Note to everyone").fill("We'll swap after dinner on the 24th. Homemade gifts count!")
    org.get_by_label("Your name").fill("German")
    shot(org, "desktop-02-new-exchange")
    org.get_by_role("button", name="Create exchange").click()
    org.wait_for_url(re.compile(r"/p/[A-Za-z0-9_-]+$"))
    org_url = org.url
    expect(org.get_by_text("Your exchange is ready.")).to_be_visible()
    shot(org, "desktop-03-organizer-welcome")
    invite = org.locator(".share__url").nth(1).inner_text()
    invite_url = "https://" + invite if not invite.startswith("localhost") else "http://" + invite
    print("invite", invite_url)

    people = {}
    for i, name in enumerate(["Ana", "Ben", "Cy"]):
        p = ctx(b, PHONE)
        p.goto(invite_url)
        expect(p.get_by_role("heading", name=re.compile("Munoz family"))).to_be_visible()
        if i == 0: shot(p, "phone-04-join")
        p.get_by_label("Your name").fill(name)
        p.get_by_role("button", name="Join exchange").click()
        p.wait_for_url(re.compile(r"/p/[A-Za-z0-9_-]+$"))
        expect(p.get_by_text("You're in.")).to_be_visible()
        if i == 0: shot(p, "phone-05-joined-welcome")
        people[name] = p

    # Duplicate name is rejected with a clear message
    d = ctx(b, PHONE); d.goto(invite_url)
    d.get_by_label("Your name").fill("ana"); d.get_by_role("button", name="Join exchange").click()
    expect(d.get_by_role("alert")).to_contain_text("already joined"); d.context.close()

    # Wishlists
    for name, items in {"Ben": [("Wool socks, size M", "https://www.etsy.com/listing/123", "$18", "Any colour but yellow"), ("Pour-over coffee kettle", "", "$35", "")], "Ana": [("A good mystery novel", "", "", "Already read all Agatha Christie")], "Cy": [("Board game: Wingspan", "https://stonemaiergames.com/games/wingspan/", "$55", "")]}.items():
        p = people[name]
        p.get_by_role("button", name="Wishlist", exact=True).click()
        for t, u, pr, n in items:
            p.get_by_role("button", name="Add an item").click()
            p.get_by_label("What would you like?").fill(t)
            p.get_by_label("Link").fill(u); p.get_by_label("Price").fill(pr); p.get_by_label("Notes").fill(n)
            p.get_by_role("button", name="Add to wishlist").click()
            expect(p.locator(".wish__title", has_text=t)).to_be_visible()
        if name == "Ben": shot(p, "phone-06-my-wishlist")
    # Edit + remove an item
    ben = people["Ben"]
    ben.get_by_role("button", name="Edit").nth(1).click()
    ben.get_by_label("Price").fill("$30"); ben.get_by_role("button", name="Save changes").click()
    expect(ben.locator(".wish__price", has_text="$30")).to_be_visible()

    # Organizer: exclusion + draw
    org.goto(org_url)
    org.get_by_role("button", name="Organize").click()
    expect(org.locator(".person__name", has_text="Cy")).to_be_visible()
    org.locator("#pair-a").select_option(label="Ana"); org.locator("#pair-b").select_option(label="Ben")
    org.get_by_role("button", name="Keep apart").click()
    expect(org.locator(".pair", has_text="Ana")).to_be_visible()
    shot(org, "desktop-07-organize-before-draw")
    org.get_by_role("button", name="Draw names").click()
    expect(org.get_by_text("Names drawn. Tell everyone")).to_be_visible()
    shot(org, "desktop-08-organize-after-draw")

    # Organizer as participant on desktop: reveal
    org.get_by_role("button", name="Your match").click()
    shot(org, "desktop-09-match-sealed", full=False)
    org.locator(".tag__card").click(); org.wait_for_timeout(1200)
    shot(org, "desktop-10-match-revealed")

    # Everyone's match is valid
    matches = {}
    for name, p in people.items():
        p.reload(); p.get_by_role("button", name="Your match").click()
        p.locator(".tag__card").click(); p.wait_for_timeout(1000)
        matches[name] = p.locator(".tag__name").inner_text()
    matches["German"] = org.locator(".tag__name").inner_text()
    print("matches", matches)
    assert all(g != r for g, r in matches.items()), "self draw"
    assert sorted(matches.values()) == sorted(matches.keys()), "not a permutation"
    assert matches["Ana"] != "Ben" and matches["Ben"] != "Ana", "exclusion broken"

    ana = people["Ana"]
    shot(ana, "phone-11-match-revealed")
    ana.locator("#msg-giftee").fill("Hi! Do you like dark or milk chocolate?")
    ana.get_by_role("button", name="Send").first.click()
    expect(ana.locator(".bubble--mine", has_text="dark or milk")).to_be_visible()

    giftee = matches["Ana"]
    gp = org if giftee == "German" else people[giftee]
    gp.reload(); gp.get_by_role("button", name="Your match").click()
    expect(gp.locator(".bubble", has_text="dark or milk")).to_be_visible()
    assert "Ana" not in gp.locator("#santa").locator("..").inner_text(), "santa identity leaked"
    gp.locator("#msg-santa").fill("Dark, the darker the better!")
    gp.locator("#msg-santa").locator("..").get_by_role("button", name="Send").click()
    expect(gp.locator(".bubble--mine", has_text="darker")).to_be_visible()
    shot(gp, ("desktop" if gp is org else "phone") + "-12-santa-thread")
    ana.reload(); ana.get_by_role("button", name="Your match").click()
    expect(ana.locator(".bubble", has_text="darker")).to_be_visible()
    shot(ana, "phone-13-reply-received")

    # Group tab + phone views of other screens
    ana.get_by_role("button", name="Group").click(); shot(ana, "phone-14-group")
    p = ctx(b, PHONE); p.goto(BASE + "/"); shot(p, "phone-15-home-saved-empty")
    p.goto(BASE + "/p/doesnotexist0000000000"); expect(p.get_by_text("Nothing under this tree.")).to_be_visible(); shot(p, "phone-16-bad-link")
    p.goto(org_url); p.get_by_role("button", name="Organize").click(); shot(p, "phone-17-organize-drawn")
    ana.goto(BASE + "/"); shot(ana, "phone-18-home-with-saved")
    d = ctx(b, DESK); d.goto(invite_url); shot(d, "desktop-19-join-closed")

    b.close()

# The flow deliberately triggers one duplicate-name join (409) and one bad link (404).
expected = ["status of 409", "status of 404"]
bad = [e for e in errors if not any(x in e for x in expected)]
print("ERRORS:", bad if bad else "none")
print("ORG_URL", org_url)
sys.exit(1 if bad else 0)

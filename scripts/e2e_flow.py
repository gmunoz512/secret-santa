"""Full user-flow check in real browsers (organizer on desktop, guests on phones).

Usage: python3 scripts/e2e_flow.py <base_url> <out_dir>

Fresh device -> splash -> "What's your name?" -> welcome -> the 7-step
wizard (Hanukkah, Snowy trees theme, one person added by name and renamed) ->
All Set -> exchange page. Three people join by invite link, one claims the
organizer's personal link, wishlists are made (with a product photo found by
link-preview), a restriction is added, names are drawn, every match is
checked, anonymous messages go both ways, and names are edited after the
draw (organizer renames someone, a participant renames themselves) without
changing any match. No accounts anywhere. Saves screenshots on the way.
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
    page.wait_for_load_state("networkidle"); page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / f"{name}.png"), full_page=full)
    print("shot", name)

def token_of(page):
    return re.search(r"/p/([A-Za-z0-9_-]{16,64})", page.url).group(1)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    stamp = time.strftime("%H%M%S")
    title = f"Munoz family Hanukkah {stamp}"

    # --- Organizer, fresh desktop: splash -> wizard -> All Set ---
    org = ctx(b, DESK)
    org.goto(BASE + "/"); org.wait_for_url("**/start"); shot(org, "desktop-01-splash", full=False)
    org.get_by_role("link", name="Get Started").click()
    expect(org.get_by_role("heading", name="What's Your Name?")).to_be_visible()
    assert org.get_by_text(re.compile("Sign up|Log in|Continue with (Apple|Google)")).count() == 0, "account UI still present"
    org.fill("#your-name", "German"); org.get_by_role("button", name="Continue").click()
    expect(org.get_by_role("heading", name=re.compile("Welcome to"))).to_be_visible()
    org.get_by_role("link", name="Create an Exchange").click()
    nxt = lambda: org.locator(".wizard__foot .btn").click()
    org.get_by_role("radio", name="Hanukkah").click(); nxt()
    org.get_by_label("Exchange Name").fill(title)
    nxt(); expect(org.get_by_role("alert")).to_contain_text("email")  # the organizer's own contact is required
    org.get_by_label("Your email").fill("german.e2e@example.com")
    shot(org, "desktop-02-wizard-details"); nxt()
    expect(org.get_by_role("heading", name="When to Draw Names?")).to_be_visible(); nxt()
    org.fill("#add-person", "Dee"); org.locator(".add-person button").click()
    expect(org.locator(".people-list__name", has_text="Dee")).to_be_visible()
    org.get_by_role("button", name="Rename Dee").click(); org.locator("input.name-edit__input").fill("Dee Lee")
    org.get_by_role("button", name=re.compile("^Save name")).click()
    expect(org.locator(".people-list__name", has_text="Dee Lee")).to_be_visible(); nxt()
    org.locator(".note-box textarea").fill("We'll swap on the last night. Homemade gifts count!"); nxt()
    invite_url = org.locator(".row-item", has_text="Copy Invite Link").locator(".row-item__sub").inner_text()
    invite_url = ("http://" if invite_url.startswith("localhost") else "https://") + invite_url
    org.locator(".row-item", has_text="Dee Lee").click()
    claim_url = org.evaluate("navigator.clipboard.readText()")
    assert "/claim/" in claim_url, claim_url
    print("invite", invite_url, "claim", claim_url)
    nxt()
    org.get_by_role("radio", name="Snowy trees").click(); nxt()
    org.wait_for_url(re.compile(r"/ready/")); expect(org.get_by_role("heading", name="All Set!")).to_be_visible()
    shot(org, "desktop-03-all-set")
    org.get_by_role("link", name="View Exchange").click()
    org.wait_for_url(re.compile(r"/p/[A-Za-z0-9_-]+")); org_token = token_of(org); org_url = f"{BASE}/p/{org_token}"
    expect(org.locator(".xcard")).to_contain_text(title)
    expect(org.locator(".xcard img").first).to_have_attribute("src", re.compile("theme-snow"))
    shot(org, "desktop-04-exchange-setup")

    # --- Guests join on phones; Dee claims her personal link ---
    people = {}
    for i, name in enumerate(["Ana", "Ben", "Cy"]):
        p = ctx(b, PHONE); p.goto(invite_url)
        expect(p.get_by_role("heading", name=title)).to_be_visible()
        expect(p.locator(".invite-head img")).to_have_attribute("src", re.compile("theme-snow"))
        if i == 0: shot(p, "phone-05-join")
        p.get_by_label("Your name").fill(name)
        if i % 2:
            p.get_by_role("radio", name="Text message").click(); p.get_by_label("Your mobile number").fill(f"(555) 555-01{10 + i}")
        else:
            p.get_by_label("Your email").fill(f"{name.lower()}.e2e@example.com")
        p.get_by_role("button", name="Join exchange").click()
        p.wait_for_url(re.compile(r"/p/[A-Za-z0-9_-]+"))
        expect(p.get_by_text("You're in.")).to_be_visible()
        if i == 0: shot(p, "phone-06-joined")
        people[name] = p
    dee = ctx(b, PHONE); dee.goto(claim_url)
    dee.get_by_role("button", name="I'm Dee Lee, open my page").click()
    dee.wait_for_url(re.compile(r"/p/[A-Za-z0-9_-]+")); people["Dee"] = dee
    again = ctx(b, PHONE); again.goto(claim_url)
    expect(again.get_by_text(re.compile("already (been )?used", re.I)).first).to_be_visible(); again.context.close()

    d = ctx(b, PHONE); d.goto(invite_url)
    d.get_by_label("Your name").fill("ana"); d.get_by_label("Your email").fill("ana2.e2e@example.com"); d.get_by_role("button", name="Join exchange").click()
    expect(d.get_by_role("alert")).to_contain_text("already joined"); d.context.close()

    # --- Wishlists ---
    lists = {
        "Ben": [("Bellroy Tokyo Tote", "https://bellroy.com/products/tokyo-tote", "$129", "Any colour but yellow"), ("Pour-over coffee kettle", "", "$35", "")],
        "Ana": [("A good mystery novel", "", "", "Already read all Agatha Christie")],
        "Cy": [("Board game: Wingspan", "", "$55", "")],
        "Dee": [("Wool socks", "", "$18", "Size M")],
    }
    for name, items in lists.items():
        p = people[name]; p.goto(f"{BASE}/p/{token_of(p)}/wishlist")
        for t, u, pr, n in items:
            p.get_by_role("button", name="Add an item").first.click()
            p.get_by_label("What would you like?").fill(t)
            p.get_by_label("Link").fill(u); p.get_by_label("Price").fill(pr); p.get_by_label("Notes").fill(n)
            p.get_by_role("button", name="Add to wishlist").click()
            expect(p.locator(".wish-row__title", has_text=t)).to_be_visible(timeout=20000)
    ben = people["Ben"]
    expect(ben.locator(".wish-row", has_text="Tokyo Tote").locator("img.wish-row__img")).to_be_visible()
    shot(ben, "phone-07-my-wishlist")
    ben.get_by_role("button", name="Edit Pour-over coffee kettle").click()
    ben.get_by_label("Price").fill("$30"); ben.get_by_role("button", name="Save changes").click()
    expect(ben.locator(".wish-row__price", has_text="$30")).to_be_visible()

    # --- Organizer: restriction + draw ---
    org.goto(f"{org_url}/manage")
    expect(org.locator(".people-list__name", has_text="Cy")).to_be_visible()
    org.get_by_role("button", name="Keep Ana apart from someone").click()
    org.locator(".sheet .row-item", has_text="Ben").click()
    expect(org.locator(".pair-chips")).to_contain_text("Ana")
    shot(org, "desktop-08-manage")
    org.goto(f"{org_url}/draw"); org.get_by_role("button", name="Draw Names").click()
    expect(org.get_by_text("Names drawn. Tell everyone")).to_be_visible()
    org.goto(org_url); expect(org.locator(".pill", has_text="Names Drawn").first).to_be_visible()
    shot(org, "desktop-09-exchange-drawn")

    # --- Every match is valid ---
    matches = {}
    everyone = dict(people, German=org)
    for name, p in everyone.items():
        p.goto(f"{BASE}/p/{token_of(p) if p is not org else org_token}/match")
        p.locator(".tag__card").click(); p.wait_for_timeout(1000)
        matches[name] = p.locator(".tag__name").inner_text().split(" ")[0]
    print("matches", matches)
    assert all(g != r for g, r in matches.items()), "self draw"
    assert sorted(matches.values()) == sorted(matches.keys()), "not a permutation"
    assert matches["Ana"] != "Ben" and matches["Ben"] != "Ana", "exclusion broken"
    shot(org, "desktop-10-match")
    shot(people["Ana"], "phone-10-match")

    # --- Anonymous messages both ways ---
    ana = people["Ana"]; ana.goto(f"{BASE}/p/{token_of(ana)}/chat")
    ana.locator("textarea").fill("Hi! Do you like dark or milk chocolate?")
    ana.get_by_role("button", name="Send").click()
    expect(ana.locator(".bubble--mine", has_text="dark or milk")).to_be_visible()
    gp = everyone[matches["Ana"]]
    gp.goto(f"{BASE}/p/{token_of(gp) if gp is not org else org_token}/chat")
    gp.get_by_role("tab", name="From your Santa").click()
    expect(gp.locator(".bubble", has_text="dark or milk")).to_be_visible()
    assert "Ana" not in gp.locator(".bubble", has_text="dark or milk").inner_text(), "santa identity leaked"
    gp.locator("textarea").fill("Dark, the darker the better!"); gp.get_by_role("button", name="Send").click()
    expect(gp.locator(".bubble--mine", has_text="darker")).to_be_visible()
    shot(gp, ("desktop" if gp is org else "phone") + "-11-santa-thread")
    ana.reload(); expect(ana.locator(".bubble", has_text="darker")).to_be_visible()

    # --- Rename after the draw: matches stay the same ---
    org.goto(f"{org_url}/manage")
    org.get_by_role("button", name="Rename Cy").click(); org.locator("input.name-edit__input").fill("Cy Young")
    shot(org, "desktop-12-rename-after-draw")
    org.get_by_role("button", name=re.compile("^Save name")).click()
    expect(org.locator(".people-list__name", has_text="Cy Young")).to_be_visible()
    ben.goto(f"{BASE}/p/{token_of(ben)}/people")
    ben.get_by_role("button", name="Rename Ben").click(); ben.locator("input.name-edit__input").fill("Benjamin")
    ben.get_by_role("button", name=re.compile("^Save name")).click()
    expect(ben.locator(".people-list__name", has_text="Benjamin")).to_be_visible()
    assert ben.get_by_role("button", name=re.compile("^Rename (Ana|German)")).count() == 0, "participant can rename others"
    for name, p in everyone.items():
        p.goto(f"{BASE}/p/{token_of(p) if p is not org else org_token}/match"); p.wait_for_selector(".tag__card")
        if p.locator(".tag__card.is-open").count() == 0: p.locator(".tag__card").click(); p.wait_for_timeout(900)
        now = p.locator(".tag__name").inner_text().split(" ")[0]
        expected = {"Cy": "Cy", "Ben": "Benjamin"}.get(matches[name], matches[name])
        assert now == expected, f"{name}'s match changed after rename: {now} vs {expected}"

    # --- Odds and ends ---
    p = ctx(b, PHONE)
    p.goto(BASE + "/p/doesnotexist0000000000"); expect(p.get_by_text("Nothing under this tree.")).to_be_visible(); shot(p, "phone-12-bad-link")
    dd = ctx(b, DESK); dd.goto(invite_url); shot(dd, "desktop-13-join-closed")
    b.close()

# The flow deliberately triggers one duplicate-name join (409) and one reused claim link (404).
expected = ["status of 409", "status of 404"]
bad = [e for e in errors if not any(x in e for x in expected)]
print("ERRORS:", bad if bad else "none")
print("ORG_URL", org_url)
sys.exit(1 if bad else 0)

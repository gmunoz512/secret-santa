"""Read-only-to-production browser regression. All external traffic is mocked/blocked."""
from datetime import date
import re
import hashlib
import base64
import uuid
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:4173"
OUT = Path("browser-smoke-screens")
OUT.mkdir(exist_ok=True)
TOKEN = "browser-smoke-test-token-123456"
INVITE = "abcd2345"
TODAY = date.today().isoformat()
VIEW = {
    "exchange": {"name": "Mock Christmas", "budget": "$50", "exchange_date": TODAY,
                 "message": "", "status": "open", "organizer_name": "Test Guest",
                 "occasion": "christmas", "theme": "giftbox", "invite_code": INVITE},
    "me": {"id": "test-member", "name": "Test Guest", "email": "guest@example.com",
           "is_organizer": True, "takes_part": True},
    "participants": [{"id": "test-member", "name": "Test Guest", "is_organizer": True,
                      "takes_part": True, "wish_count": 0}],
    "my_wishlist": [], "exclusions": [], "giftee": None, "santa": None,
}

def run(browser, label, size):
    context = browser.new_context(viewport=size, reduced_motion="reduce", service_workers="block")
    state = {"confirmed": False, "secret": None, "reveal_reads": 0, "photo": None, "drawn": False, "creates": 0, "offline": False, "wishes": [], "views": 0, "hold_view": False, "pending": [], "account_imports": 0, "resends": 0}
    DRAW_AT = TODAY + "T12:00:00Z"
    RECIPIENT_WISH = {"id":"recipient-wish", "title":"Blue mug", "url":None, "price":"$12", "notes":None}
    def fulfill_view(route, headers, view):
        if urlsplit(route.request.url).path.endswith("/get_my_view_snapshot"):
            args = route.request.post_data_json
            revision = hashlib.sha256(json.dumps([args["p_token"], view], sort_keys=True).encode()).hexdigest()
            if args.get("p_revision") == revision:
                state["unchanged_views"] = state.get("unchanged_views", 0) + 1
                return route.fulfill(headers=headers, json={"kind": "unchanged", "revision": revision})
            return route.fulfill(headers=headers, json={"kind": "full", "revision": revision, "view": view})
        return route.fulfill(headers=headers, json=view)

    def intercept(route):
        url = urlsplit(route.request.url)
        if url.hostname == "127.0.0.1":
            return route.continue_()
        if url.path.startswith("/rest/v1/rpc/") or url.path.startswith("/functions/v1/") or url.path.startswith("/auth/v1/"):
            headers = {"access-control-allow-origin": BASE, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "*"}
            if route.request.method == "OPTIONS":
                return route.fulfill(status=204, headers=headers)
            fn = url.path.rsplit("/", 1)[-1]
            if fn == "signup":
                return route.fulfill(headers=headers, json={"id": "pending-user", "email": "pending@example.com"})
            if fn == "resend":
                assert route.request.post_data_json["code_challenge_method"] == "s256"
                state["resends"] += 1
                return route.fulfill(headers=headers, json={})
            if fn == "token":
                if state["confirmed"]:
                    jwt = "mock." + base64.urlsafe_b64encode(json.dumps({"email": "pending@example.com", "sub": "00000000-0000-4000-8000-000000000001"}).encode()).decode().rstrip("=") + ".mock"
                    return route.fulfill(headers=headers, json={"access_token": jwt, "refresh_token": "mock-refresh", "expires_in": 3600})
                return route.fulfill(headers=headers, status=400, json={"error_code": "email_not_confirmed", "msg": "Email not confirmed"})
            if fn == "get_claim":
                code = route.request.post_data_json["p_code"]
                if code == "claimslow":
                    state.setdefault("held_claims", []).append((route, headers))
                    return
                person = {"claimfirst": "First Invite", "claimsecond": "Second Invite"}.get(code)
                if not person:
                    return route.fulfill(headers=headers, body="null", content_type="application/json")
                return route.fulfill(headers=headers, json={**VIEW["exchange"], "name": person + " Exchange", "person_name": person, "contact_kind": "email", "contact_hint": "f***@example.invalid"})
            if fn == "claim_spot":
                raise AssertionError("Read-isolation test must not claim an invitation")
            if fn == "get_invite":
                if route.request.post_data_json["p_code"] != INVITE:
                    return route.fulfill(headers=headers, body="null", content_type="application/json")
                return route.fulfill(headers=headers, json={**VIEW["exchange"], "theme": state.get("invite_theme", "lights"), "name": "Mock invited exchange", "people": ["Test Guest", "Nickname"], "roster": [{"name": "Test Guest", "confirmed": True}, {"name": "Nickname", "confirmed": state.get("invite_confirmed", False)}]})
            if fn == "confirm_invited_name":
                data = route.request.post_data_json
                assert data == {"p_code": INVITE, "p_name": "Nickname", "p_email": "guest@example.invalid"}
                assert not state.get("invite_confirmed", False)
                state["invite_confirmed"] = True
                return route.fulfill(headers=headers, json={"confirmed": True})
            if fn == "create_account_exchange":
                assert state["confirmed"] and route.request.headers.get("authorization", "").startswith("Bearer ")
                args = route.request.post_data_json
                assert args["p_contact_kind"] == "sms" and args["p_contact"] == "+15552014478"
                state["owned_create"] = True
                return route.fulfill(headers=headers, json={"token": TOKEN, "invite_code": INVITE})
            if fn == "create_exchange":
                assert not route.request.headers.get("authorization"), "Guest creation must not borrow account identity"
                state["creates"] += 1
                return route.fulfill(headers=headers, json={"token": TOKEN, "invite_code": INVITE})
            if fn == "get_participant_reveal_photo":
                data = route.request.post_data_json
                assert data["p_token"] == TOKEN
                if data["p_id"] is None:
                    assert state["drawn"], "Secret picture requested before draw"
                    state["reveal_reads"] += 1
                    if state.get("hold_reveal"):
                        state["held_reveal"] = (route, headers)
                        return
                else:
                    assert data["p_id"] == "test-member"
                return route.fulfill(headers=headers, body=__import__("json").dumps(state["secret"]), content_type="application/json")
            if fn == "set_participant_reveal_photo":
                data = route.request.post_data_json
                assert data["p_token"] == TOKEN and data["p_id"] == "test-member"
                state["secret"] = data["p_photo"]
                assert state["secret"] is None or (state["secret"].startswith("data:image/jpeg;base64,/9j/") and len(base64.b64decode(state["secret"].split(",",1)[1])) <= 262144)
                return route.fulfill(headers=headers, json=None)
            if fn == "set_participant_photo":
                data = route.request.post_data_json
                assert data["p_token"] == TOKEN and data["p_id"] == "test-member"
                state["photo"] = data["p_photo"]
                assert state["photo"] is None or (state["photo"].startswith("data:image/jpeg;base64,/9j/") and len(state["photo"]) <= 24576)
                return route.fulfill(headers=headers, json=None)
            if fn in ("get_my_view", "get_my_view_snapshot"):
                state["views"] += 1
                if state["hold_view"]:
                    state["pending"].append((route, headers))
                    return
                return route.fulfill(headers=headers, status=503, json={"message": "Mock offline"}) if state["offline"] else fulfill_view(route, headers, {**VIEW, "me": {**VIEW["me"], "photo": state["photo"]}, "participants": [{**VIEW["participants"][0], "photo": state["photo"]}] + ([{"id": "test-pending-member", "name": "Pending Guest", "is_organizer": False, "takes_part": True, "wish_count": 0, "pending": not state.get("roster_confirmed", False)}] if state.get("test_roster") else []) + state.get("late_people", []), "exchange": {**VIEW["exchange"], "status": "drawn" if state["drawn"] else "open", "drawn_at": DRAW_AT if state["drawn"] else None}, "giftee": {"name": "Secret Recipient", "photo": state["photo"], "wishlist": [RECIPIENT_WISH], "thread": []} if state["drawn"] else None, "santa": {"thread": []} if state["drawn"] else None, "my_wishlist": state["wishes"]})
            if fn == "save_wish_item":
                data = route.request.post_data_json
                wish = {"id": "wish-1", "title": data["p_title"], "url": data["p_url"], "price": data["p_price"], "notes": data["p_notes"]}
                state["wishes"].append(wish)
                return route.fulfill(headers=headers, json={"id": wish["id"]})
            if fn == "admin_check":
                return route.fulfill(headers=headers, json=False)
            if fn in ("my_personal_wishlist", "save_personal_wishlist"):
                assert state["confirmed"] and route.request.headers.get("authorization", "").startswith("Bearer ")
                state.setdefault("cloud_personal", {"revision": None, "items": []})
                if fn == "save_personal_wishlist":
                    data = route.request.post_data_json
                    if data["p_revision"] != state["cloud_personal"]["revision"]:
                        return route.fulfill(headers=headers, status=400, json={"message": "Your wishlist changed on another device. Refresh and try again."})
                    state["cloud_personal"] = {"revision": str(uuid.uuid4()), "items": data["p_items"]}
                return route.fulfill(headers=headers, json=state["cloud_personal"])
            if fn in ("late_round_status","add_late_people","complete_late_round"):
                args = route.request.post_data_json
                assert args["p_token"] == TOKEN and state["drawn"]
                if fn == "add_late_people":
                    assert args["p_names"] == ["Late Alex", "Late Jamie", "Late Taylor"]
                    state["late_people"] = [{"id":f"late-{i}", "name":name, "is_organizer":False, "takes_part":True, "wish_count":0, "pending":True, "claim_code":f"test-late-{i}"} for i,name in enumerate(args["p_names"])]
                    state["late_round"] = {"id":"mock-late-round","member_ids":[p["id"] for p in state["late_people"]]}
                    return route.fulfill(headers=headers, json=3)
                if fn == "complete_late_round":
                    assert args["p_round"] == "mock-late-round" and all(not p["pending"] for p in state["late_people"])
                    state["late_round"] = None
                    return route.fulfill(headers=headers, json=3)
                return route.fulfill(headers=headers, body=json.dumps(state.get("late_round")), content_type="application/json")
            if fn in ("my_gift_purchase_marks","set_my_gift_purchase","my_shipping_address","set_my_shipping_address","my_recipient_shipping_address"):
                args = route.request.post_data_json
                assert args["p_token"] == TOKEN and args["p_drawn_at"] == DRAW_AT and state["drawn"]
                if fn == "set_my_gift_purchase":
                    assert args["p_wish_id"] == RECIPIENT_WISH["id"] and args["p_title"] == RECIPIENT_WISH["title"]
                    state["purchase_marks"] = [args["p_wish_id"]] if args["p_purchased"] else []
                if fn in ("my_gift_purchase_marks","set_my_gift_purchase"):
                    assert state["reveal_reads"] > 0, "Purchase marks requested before reveal"
                    return route.fulfill(headers=headers, json=state.get("purchase_marks",[]))
                if fn == "set_my_shipping_address":
                    state["own_shipping"] = {"address":args["p_address"], "expires_at":"2099-01-01T00:00:00Z"} if args["p_address"] else None
                if fn == "my_recipient_shipping_address":
                    state["shipping_reads"] = state.get("shipping_reads",0)+1
                    return route.fulfill(headers=headers, json={"address":"Synthetic PO Box 456","expires_at":"2099-01-01T00:00:00Z"})
                return route.fulfill(headers=headers, body=json.dumps(state.get("own_shipping")), content_type="application/json")
            if fn in ("my_family_profiles","save_family_profile","delete_family_profile"):
                assert state["confirmed"] and route.request.headers.get("authorization","").startswith("Bearer ")
                profiles = state.setdefault("family_profiles",[])
                if fn == "my_family_profiles":
                    return route.fulfill(headers=headers,json=profiles)
                args = route.request.post_data_json
                old = next((p for p in profiles if p["id"]==args["p_id"]),None)
                assert args["p_revision"] == (old["revision"] if old else None)
                if old: profiles.remove(old)
                if fn == "delete_family_profile":
                    return route.fulfill(headers=headers,body="null",content_type="application/json")
                profile = {"id":args["p_id"],"name":args["p_name"],"items":args["p_items"],"revision":str(uuid.uuid4())}
                profiles.append(profile)
                return route.fulfill(headers=headers,json=profile)
            if fn == "repeat_exchange_info":
                return route.fulfill(headers=headers, json={"imported": False, "avoid_previous": False})
            if fn == "organizer_delivery_summary":
                return route.fulfill(headers=headers,json=[{"id":"test-member","channel":"email","status":"queued" if state.get("retried") else "failed"}])
            if fn == "retry_unsent_links":
                args = route.request.post_data_json
                assert args["p_token"] == TOKEN and args["p_channels"] == ["email"]
                state["retried"] = True
                return route.fulfill(headers=headers,json={"queued":1,"skipped":0,"throttled":0})
            if fn == "exchange_reminder_settings":
                return route.fulfill(headers=headers, json={"rsvp": False, "wishlist": False, "opted_out": False, "email_eligible": True})
            if fn == "my_exchanges":
                assert state["confirmed"] and route.request.headers.get("authorization", "").startswith("Bearer ")
                state["account_imports"] += 1
                return route.fulfill(headers=headers, json=[] if state.get("account_hidden") else [{"token": TOKEN, "name": "Mock Christmas", "me": "Test Guest"}])
            if fn == "set_account_exchange_hidden":
                assert state["confirmed"] and route.request.headers.get("authorization", "").startswith("Bearer ")
                data = route.request.post_data_json
                assert data["p_token"] == TOKEN
                state["account_hidden"] = data["p_hidden"]
                return route.fulfill(headers=headers, json=True)
            if fn == "guide_gifts":
                return route.fulfill(headers=headers, json=[])
            if fn == "notify":
                return route.fulfill(headers=headers, json={"email": state.get("sender_ready", False), "sms": False})
            if fn == "set_draw_schedule":
                return route.fulfill(headers=headers, json={})
            return route.fulfill(headers=headers, status=400, json={"message": "Unexpected mock RPC"})
        return route.abort()
    context.route("**/*", intercept)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    def spa(path):
        page.evaluate("(path) => { history.pushState(null, '', path); window.dispatchEvent(new Event('santaclaude:navigate')); }", path)
    def shot(name):
        page.screenshot(path=str(OUT / f"{label}-{name}.png"), full_page=True, animations="disabled")
    def fit():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), "Horizontal overflow"
    page.goto(BASE + "/")
    expect(page.get_by_role("link", name="Get Started")).to_be_visible()
    expect(page.get_by_role("heading", name="Santacló. Secret Santa")).to_be_visible()
    expect(page.get_by_role("button", name="Have a link? Paste it")).to_be_visible()
    expect(page.locator('meta[name="theme-color"]')).to_have_attribute("content", "#04170d")
    def entry_fits():
        page.wait_for_function("""() => {
            const frame = document.querySelector('.entry-screen__frame');
            if (!frame) return false;
            const elements = [frame, ...frame.querySelectorAll('.entry-screen__brand img, .entry-screen__gifts, .entry-screen__body, .entry-screen__loading-body, .entry-screen__actions a, .entry-screen__links button, .entry-screen__progress')];
            return document.documentElement.scrollHeight <= innerHeight + 2 && elements.every(el => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0 && r.top >= -2 && r.bottom <= innerHeight + 2 && r.left >= -2 && r.right <= innerWidth + 2;
            });
        }""", timeout=5000)
    if size["width"] < 960:
        expect(page.locator(".welcome-reference__art img")).to_have_js_property("naturalWidth", 780)
        expect(page.locator(".welcome-reference__lost-joke")).to_have_text("Po te jodite")
        expect(page.locator(".welcome-reference__lost-joke")).to_have_css("font-style", "italic")
        assert page.locator(".welcome-reference").evaluate("(el) => Math.abs(el.clientWidth / el.clientHeight - 2/3) < 0.01"), "Approved artwork must keep its aspect ratio"
        assert page.locator(".entry-screen--exact").evaluate("""el => {
            const before = getComputedStyle(el, "::before");
            const after = getComputedStyle(el, "::after");
            return parseFloat(before.height) > 0 && parseFloat(after.height) > 0 && before.backgroundImage.includes("welcome-exact.webp") && after.backgroundImage.includes("welcome-exact.webp");
        }"""), "Tall mobile artwork must extend above and below the approved composition"
    else:
        page.wait_for_function("() => [...document.querySelectorAll('.entry-screen__frame img')].every(img => img.naturalWidth > 0)")
        expect(page.locator(".welcome-reference")).to_have_count(0)
        expect(page.get_by_role("heading", name="Make Your Holiday Exchange Magical")).to_be_visible()
        expect(page.locator(".desktop-entry__art--welcome")).to_be_visible()
        for width, height in [(1440, 900), (1366, 600), (1024, 500), (800, 450)]:
            page.set_viewport_size({"width": width, "height": height})
            entry_fits()
            shot(f"splash-{width}x{height}")
        page.set_viewport_size({"width": 390, "height": 844})
        expect(page.locator(".welcome-reference")).to_be_visible()
        page.set_viewport_size(size)
        expect(page.locator(".entry-screen__frame")).to_be_visible()
        entry_fits()
    # Heavy feature modules should not be downloaded just to show the welcome.
    initial_resources = page.evaluate("performance.getEntriesByType('resource').map(e => e.name)")
    assert not any("/assets/" + route + "-" in url for route in ("GiftGuide", "Wishes", "PersonPage", "Wizard", "AdminEntry") for url in initial_resources), "Feature bundle loaded on splash"
    fit(); shot("01-splash")
    # Switch between personal invitations in the same document. Form state
    # and late responses must never cross invitation boundaries.
    spa("/claim/claimfirst")
    expect(page.get_by_role("button", name="I'm First Invite, open my page")).to_be_visible()
    page.get_by_role("button", name="Use a different one").click()
    spa("/claim/claimslow")
    expect(page.get_by_role("progressbar", name="Opening your invite…")).to_be_visible()
    expect(page.get_by_role("button", name="I'm First Invite, open my page")).to_have_count(0)
    for _ in range(100):
        if state.get("held_claims"):
            break
        page.wait_for_timeout(50)
    assert state.get("held_claims"), "Slow claim request did not reach the mock"
    spa("/claim/claimsecond")
    expect(page.get_by_role("button", name="I'm Second Invite, open my page")).to_be_visible()
    expect(page.get_by_role("button", name="Use a different one")).to_be_visible()
    for pending, headers in state.pop("held_claims"):
        pending.fulfill(headers=headers, json={**VIEW["exchange"], "name": "Late Invite Exchange", "person_name": "Late Invite"})
    page.wait_for_timeout(200)
    expect(page.get_by_role("button", name="I'm Second Invite, open my page")).to_be_visible()
    expect(page).to_have_title("Second Invite Exchange | Santaclo")
    expect(page.get_by_role("button", name="I'm Late Invite, open my page")).to_have_count(0)
    spa("/claim/invalidcode")
    expect(page.get_by_text("This personal invite has already been used.", exact=False)).to_be_visible()
    spa("/claim/claimfirst")
    expect(page.get_by_role("button", name="I'm First Invite, open my page")).to_be_visible()
    page.goto(BASE + "/")
    expect(page.get_by_role("link", name="Get Started")).to_be_visible()

    page.get_by_role("button", name="Have a link? Paste it").click()
    expect(page.get_by_role("dialog", name="Open a link")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.get_by_role("dialog", name="Open a link")).to_have_count(0)
    page.get_by_role("link", name="Sign in", exact=True).click()
    expect(page).to_have_url(BASE + "/signin")
    expect(page.locator('meta[name="theme-color"]')).to_have_attribute("content", "#F5EFE4")
    page.goto(BASE + "/")
    page.get_by_role("link", name="Get Started").click()
    page.locator("#your-name").fill("Test Guest")
    page.get_by_role("button", name="Continue as guest").click()
    expect(page.get_by_role("heading", name="Welcome to Santaclo!")).to_be_visible()
    shot("02-welcome")
    page.goto(BASE + "/")
    expect(page.get_by_role("link", name="Get Started")).to_be_visible()
    page.get_by_role("link", name="Get Started").click()
    expect(page).to_have_url(BASE + "/home")
    expect(page.locator(".home__hello--festive")).to_be_visible()
    expect(page.locator(".home__join h2")).to_have_text("No exchanges yet")
    expect(page.locator(".home__join .flor")).to_have_js_property("naturalWidth", 155)
    expect(page.locator(".home__join .festive-invite__art svg")).to_have_count(2)
    expect(page.locator(".home__divider")).to_be_visible()
    assert page.locator(".home__divider").evaluate("(el) => { const line=el.getBoundingClientRect(); const cards=document.querySelector('.home__cards').getBoundingClientRect(); const invite=document.querySelector('.home__join').getBoundingClientRect(); return Math.abs((line.top-cards.bottom)-(invite.top-line.bottom)) < 2; }"), "Gold divider must be centered between cards"
    expect(page.locator(".home__start .flor")).to_have_count(0)
    assert page.locator(".home__join").evaluate("(el) => el.getBoundingClientRect().top - document.querySelector('.home__cards').getBoundingClientRect().bottom >= 90"), "Invitation card needs breathing room"
    expect(page.locator(".home__start .festive-heading__rule")).to_be_visible()
    fit(); shot("03-home-empty")
    spa("/gifts")
    expect(page.get_by_role("heading", name="Gift Guide", exact=True)).to_be_visible()
    assert page.evaluate("performance.getEntriesByType('resource').some(e => e.name.includes('/assets/GiftGuide-'))"), "Gift Guide chunk was not loaded on navigation"
    expect(page.locator(".gg-head__art")).to_have_js_property("naturalWidth", 302)
    expect(page.locator(".gg-disclosure")).to_contain_text("We may earn commissions from these links at no extra cost to you.")
    page.get_by_role("button", name="Read more", exact=True).click()
    expect(page.get_by_role("dialog", name="About these links")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator(".gg-card--idea")).to_have_count(0)
    page.locator(".gg-guide").filter(has_text="$25 to $50").click()
    expect(page.locator(".gg-results").get_by_role("heading", name="GentleSoft ribbed heated throw", exact=True)).to_be_visible()
    expect(page.locator(".gg-card--idea")).to_have_count(0)
    page.get_by_role("button", name="Clear filters").click()
    search_gifts = page.get_by_role("searchbox", name="Search gifts")
    search_gifts.fill("kitchenware")
    expect(page.locator(".gg-results .gg-grid > li").first).to_be_visible()
    # Results now come 24 at a time; open the rest before looking for a later match.
    show_more = page.get_by_role("button", name="Show 24 more")
    for _ in range(20):
        if show_more.count() == 0:
            break
        show_more.click()
    expect(page.get_by_role("heading", name="CREAMi 7-in-1 ice cream maker, NC299AMZ", exact=True)).to_be_visible()
    page.get_by_role("button", name="Clear filters").click()
    fit(); shot("gift-guide")
    spa("/exchanges")
    expect(page.get_by_role("heading", name="No exchanges yet")).to_be_visible()
    fit(); shot("exchanges-empty")
    # Opening or rejecting a shared invitation must not confirm a reserved nickname.
    before_invite_views = state["views"]
    spa("/join/" + INVITE)
    expect(page.get_by_role("heading", name="Mock invited exchange", exact=True)).to_be_visible()
    expect(page.locator("#santa-list-title")).to_be_visible()
    expect(page.locator("#naughty-list-title")).to_be_visible()
    for title, asset in [("santa-list-title", "roster-santa-latino.svg"), ("naughty-list-title", "roster-coal-sack.svg")]:
        emblem = page.locator("#" + title + " img.santa-roster__art")
        expect(emblem).to_have_attribute("src", "/img/" + asset)
        expect(emblem).to_have_js_property("naturalWidth", 144)
    fit(); shot("invitation-illustrated-rosters")
    expect(page.get_by_role("button", name="Confirm as Nickname")).to_be_visible()
    expect(page.get_by_role("button", name="Confirm as Nickname")).to_be_disabled()
    expect(page.get_by_text("Ask the organizer for your personal invitation", exact=False)).to_be_visible()
    expect(page.get_by_role("button", name="Join as a new guest")).to_be_enabled()
    assert not state.get("invite_confirmed", False)
    state["sender_ready"] = True
    page.reload()
    expect(page.get_by_role("button", name="Confirm as Nickname")).to_be_enabled()
    page.get_by_role("button", name="Confirm as Nickname").click()
    page.get_by_role("dialog", name="Confirm participation?").get_by_role("button", name="No", exact=True).click()
    assert not state.get("invite_confirmed", False)
    spa("/home")
    spa("/exchanges")
    expect(page.locator(".pending-invite-card")).to_contain_text("Unconfirmed")
    cover = page.locator(".pending-invite-card img.x-card__thumb")
    expect(cover).to_have_attribute("src", "/img/theme-lights-sm.webp")
    page.wait_for_function("() => document.querySelector('.pending-invite-card img')?.naturalWidth > 0")
    expect(page.get_by_role("heading", name="No exchanges yet")).to_have_count(0)
    # Backwards compatibility for already-open invites without a stored cover.
    page.evaluate("() => { const key='santaclo:pending-invitations'; const rows=JSON.parse(sessionStorage.getItem(key)); rows.forEach(row => delete row.theme); sessionStorage.setItem(key, JSON.stringify(rows)); }")
    page.reload()
    expect(page.locator(".pending-invite-card")).to_have_count(1)
    expect(cover).to_have_attribute("src", "/img/theme-lights-sm.webp")
    fresh = context.new_page()
    fresh.goto(BASE + "/exchanges")
    expect(fresh.locator(".pending-invite-card")).to_have_count(0)
    fresh.close()
    page.locator(".pending-invite-card").click()
    page.get_by_role("button", name="Confirm as Nickname").click()
    page.get_by_role("button", name="Yes, that's me").click()
    page.get_by_label("Your email", exact=True).fill("guest@example.invalid")
    page.get_by_role("button", name="Confirm participation", exact=True).click()
    expect(page.get_by_text("You're confirmed!", exact=True)).to_be_visible()
    expect(page.get_by_text("Check your email for your private exchange link", exact=False)).to_be_visible()
    expect(page.locator(".santa-roster").first).to_contain_text("Nickname")
    expect(page.get_by_role("button", name="Confirm as Nickname")).to_have_count(0)
    assert state.get("invite_confirmed", False)
    assert state["views"] == before_invite_views, "Shared invite exposed private membership"
    spa("/exchanges")
    expect(page.locator(".pending-invite-card")).to_contain_text("Confirmed")
    expect(cover).to_have_attribute("src", "/img/theme-lights-sm.webp")
    page.reload()
    expect(cover).to_have_attribute("src", "/img/theme-lights-sm.webp")
    # A later organizer cover change is reflected without losing confirmation.
    state["invite_theme"] = "snow"
    page.reload()
    expect(cover).to_have_attribute("src", "/img/theme-snow-sm.webp")
    expect(page.locator(".pending-invite-card")).to_contain_text("Confirmed")
    page.get_by_role("button", name="Dismiss invitation to Mock invited exchange").click()
    expect(page.get_by_role("heading", name="No exchanges yet")).to_be_visible()
    page.goto(BASE + "/wishes")
    expect(page.get_by_role("radio", name="Personal")).to_be_visible()
    page.locator(".empty-wish button").click()
    page.get_by_label("What would you like?").fill("Test wool scarf")
    page.get_by_role("button", name="Add to wishlist").click()
    expect(page.get_by_role("button", name="Edit Test wool scarf")).to_be_visible()
    page.reload()
    expect(page.get_by_role("button", name="Edit Test wool scarf")).to_be_visible()
    shot("personal-wishlist")
    page.goto(BASE + "/home")
    trigger = page.get_by_role("button", name="Open an invite or private link")
    trigger.scroll_into_view_if_needed(); trigger.focus(); trigger.click()
    dialog = page.get_by_role("dialog", name="Open a link")
    expect(dialog).to_be_visible()
    expect(dialog.get_by_role("button", name="Lost your link? Po te jodite.")).to_be_visible()
    for key in ["Tab", "Tab", "Tab", "Tab", "Shift+Tab"]:
        page.keyboard.press(key)
        assert dialog.evaluate("(el) => el.contains(document.activeElement)"), "Focus escaped dialog"
    shot("04-link-dialog")
    dialog.get_by_role("button", name="Lost your link? Po te jodite.").click()
    dialog.get_by_role("radio", name="Text message").click()
    expect(dialog.get_by_text("This delivery channel is unavailable right now.", exact=False)).to_be_visible()
    expect(dialog.get_by_role("button", name="Send my links")).to_be_disabled()
    expect(dialog.get_by_role("link", name="Sign in")).to_be_visible()
    dialog.get_by_role("radio", name="Email").click()
    expect(dialog.get_by_role("button", name="Send my links")).to_be_enabled()
    page.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    expect(trigger).to_be_focused()
    page.get_by_role("link", name="Create New Exchange").click()
    expect(page.get_by_label("Exchange Name")).to_be_visible()
    page.get_by_label("Exchange Name").fill("Mock Christmas")
    page.get_by_label("Your email").fill("guest@example.com")
    page.locator(".wizard__foot .btn").click()
    expect(page.get_by_role("heading", name="When to Draw Names?")).to_be_visible()
    page.locator(".wizard__foot .btn").click()
    expect(page.locator(".note-box")).to_be_visible()
    assert state["creates"] == 0, "Created before final confirmation"
    page.goto(BASE + "/home")
    page.get_by_role("link", name="Create New Exchange").click()
    expect(page.get_by_role("heading", name="Resume your draft?")).to_be_visible()
    page.get_by_role("button", name="Resume setup").click()
    expect(page.locator(".note-box")).to_be_visible()
    page.locator(".wizard__foot .btn").click()
    expect(page.locator(".tiles--3")).to_be_visible()
    shot("05-theme")
    page.get_by_role("button", name="Create Exchange").click()
    expect(page.get_by_role("heading", name="All Set!")).to_be_visible()
    assert state["creates"] == 1
    shot("06-ready")
    # An exchange this device explicitly opened is remembered across a fresh visit;
    # legacy whole-list bearer caches are still purged and never reopened.
    page.evaluate("(token) => localStorage.setItem('santaclaude:exchanges', JSON.stringify([{token: token + 'x', name: 'Legacy', me: 'Test Guest', savedAt: 1}]))", TOKEN)
    page.goto(BASE + "/")
    expect(page.get_by_role("link", name="Sign in")).to_be_visible()
    page.get_by_role("link", name="Get Started").click()
    expect(page).to_have_url(BASE + "/home")
    expect(page.locator(".home__hello--festive")).to_be_visible()
    expect(page.locator(".hx-row")).to_have_count(1)
    assert page.evaluate("localStorage.getItem('santaclaude:exchanges')") is None
    assert page.evaluate("(t) => Object.keys(localStorage).every(k => !k.includes(t))", TOKEN), "token used in a storage key"
    assert page.evaluate("(t) => !location.href.includes(t)", TOKEN)
    # Forget this device, then the exchange is only reachable through its link again.
    page.evaluate("() => { for (const k of Object.keys(localStorage)) if (k.startsWith('santaclo:device-exchange:')) localStorage.removeItem(k); }")
    before = state["views"]
    page.goto(BASE + "/home")
    expect(page.locator(".home__hello--festive")).to_be_visible()
    expect(page.locator(".hx-row")).to_have_count(0)
    assert state["views"] == before, "Forgotten exchange was fetched"
    state["hold_view"] = True
    page.goto(BASE + "/p/" + TOKEN, wait_until="domcontentloaded")
    expect(page.get_by_role("progressbar", name="Opening your exchange…")).to_be_visible()
    expect(page.get_by_role("heading", name="Exchange progress")).to_have_count(0)
    if size["width"] >= 960:
        expect(page.get_by_role("heading", name="Getting your exchange ready…")).to_be_visible()
        expect(page.locator(".desktop-entry__art--loading img")).to_have_js_property("complete", True)
        for width, height in [(1440, 900), (1366, 600), (1024, 500), (800, 450)]:
            page.set_viewport_size({"width": width, "height": height})
            entry_fits()
            shot(f"loading-{width}x{height}")
        page.set_viewport_size(size)
    fit(); shot("entry-loading")
    state["hold_view"] = False
    for pending, headers in state["pending"]:
        fulfill_view(pending, headers, {**VIEW, "my_wishlist": state["wishes"]})
    state["pending"].clear()
    expect(page.get_by_role("heading", name="Exchange progress")).to_be_visible()
    spa("/home")
    expect(page.locator(".hx-row")).to_be_visible()
    exchanges = page.get_by_role("region", name="Your exchanges")
    assert exchanges.evaluate("(el) => el.getBoundingClientRect().top") < page.locator(".home__start").evaluate("(el) => el.getBoundingClientRect().top")
    assert page.evaluate("() => { const groups = document.querySelector('[aria-labelledby=\"home-groups-title\"]'); return !groups || groups.getBoundingClientRect().top < document.querySelector('.home__start').getBoundingClientRect().top; }")
    expect(page.locator(".hx-row img.hx-row__tile")).to_have_attribute("src", "/img/theme-giftbox-sm.webp")
    page.wait_for_function("() => document.querySelector('.hx-row img')?.naturalWidth > 0")
    fit(); shot("07-home-returning")
    expect(page.locator(".hx-countdown")).to_have_text("Exchange today")
    spa("/wishes")
    # With an exchange, My Wishlist opens on the list Santa sees, never the private one.
    expect(page.get_by_role("radio", name="Mock Christmas")).to_have_attribute("aria-checked", "true")
    expect(page.locator(".wishlist-page__note")).to_have_text("Your Santa sees this list · tap to edit")
    page.get_by_role("radio", name="Personal (private)").click()
    expect(page.get_by_text("Your Secret Santa can't see this list.", exact=False)).to_be_visible()
    # Items saved privately earlier can be shared with Santa in one go (preselected).
    page.get_by_role("button", name="Share 1 item with your Santa").click()
    expect(page.get_by_role("dialog", name="Copy to an exchange")).to_be_visible()
    expect(page.get_by_role("checkbox", name="Test wool scarf")).to_be_checked()
    expect(page.get_by_role("button", name="Copy selected items")).to_be_enabled()
    page.get_by_role("button", name="Copy selected items").click()
    expect(page.get_by_role("dialog", name="Copy to an exchange")).to_have_count(0)
    assert len(state["wishes"]) == 1 and state["wishes"][0]["title"] == "Test wool scarf"
    expect(page.get_by_role("button", name=re.compile(r"^Share \d+ items? with your Santa"))).to_have_count(0)
    page.get_by_role("radio", name="Mock Christmas").click()
    expect(page.get_by_role("button", name="Edit Test wool scarf")).to_be_visible()
    spa("/p/" + TOKEN)
    expect(page.get_by_role("heading", name="Exchange progress")).to_be_visible()
    shot("organizer-progress")
    spa("/join/" + INVITE)
    expect(page.get_by_role("link", name="Open organizer dashboard")).to_be_visible()
    expect(page.get_by_role("button", name="Join as a new guest")).to_have_count(0)
    page.get_by_role("link", name="Open organizer dashboard").click()
    expect(page.get_by_role("heading", name="Exchange progress")).to_be_visible()
    spa("/exchanges")
    expect(page.locator(".pending-invite-card")).to_have_count(0)
    page.goto(BASE + "/p/" + TOKEN + "/profile")
    page.get_by_role("button", name="Edit photo for Test Guest").click()
    import base64
    png = page.evaluate("() => { const c=document.createElement('canvas'); c.width=c.height=40; const x=c.getContext('2d'); x.fillStyle='#a22'; x.fillRect(0,0,40,40); return c.toDataURL().split(',')[1]; }")
    # Simulate a browser where the data-URL encoder fails and JPEG metadata exceeds the server limit.
    page.evaluate("""() => {
      const proto = HTMLCanvasElement.prototype, blob = proto.toBlob;
      proto.toDataURL = () => 'data:,';
      proto.toBlob = function(callback, type, quality) {
        blob.call(this, async value => {
          if (!value) return callback(null);
          const bytes = new Uint8Array(await value.arrayBuffer());
          const extra = new Uint8Array(22002);
          extra.set([255, 225, 85, 240]); // APP1 segment, length 22000
          callback(new Blob([bytes.slice(0, 2), extra, bytes.slice(2)], {type: 'image/jpeg'}));
        }, type, quality);
      };
    }""")
    page.locator("input[type=file]").set_input_files({"name": "portrait.png", "mimeType": "image/png", "buffer": base64.b64decode(png)})
    expect(page.locator(".profile-photo__button img")).to_be_visible()
    assert state["photo"]
    spa("/exchanges")
    expect(page.locator(".exchange-roster-card")).to_be_visible()
    expect(page.get_by_role("region", name="Santa’s List")).to_contain_text("Test Guest")
    expect(page.get_by_role("region", name="Santa’s List")).to_contain_text("1 confirmed")
    expect(page.get_by_role("region", name="Naughty’s List")).to_contain_text("0 unconfirmed")
    state["test_roster"] = True
    page.goto(BASE + "/p/" + TOKEN)
    expect(page.get_by_role("heading", name="Exchange progress")).to_be_visible()
    spa("/exchanges")
    expect(page.get_by_role("region", name="Naughty’s List")).to_contain_text("Pending Guest")
    expect(page.get_by_role("region", name="Naughty’s List")).to_contain_text("1 unconfirmed")
    expect(page.get_by_role("region", name="Santa’s List")).not_to_contain_text("Pending Guest")
    expect(page.get_by_role("region", name="Naughty’s List").get_by_role("button")).to_have_count(0)
    for artwork in page.locator(".exchange-roster__head img").all():
        expect(artwork).to_have_js_property("naturalWidth", 144)
    fit(); shot("exchange-confirmation-rosters")
    # Exercise real links, not only synthetic router events. The current membership
    # is already loaded: even with the next RPC held, opening the exchange should
    # show its roster immediately and the Exchanges tab should navigate directly.
    state["hold_view"] = True
    before_reads = state["views"]
    # All overview refresh signals and the subsequent detail navigation
    # must share the same in-flight request for this exact private token.
    page.evaluate("() => { for (let i = 0; i < 3; i++) window.dispatchEvent(new Event('santaclaude:device-change')); }")
    page.locator(".exchange-roster-card .x-card").click()
    expect(page).to_have_url(BASE + "/p/" + TOKEN)
    expect(page.get_by_role("region", name="Santa’s List")).to_contain_text("Test Guest", timeout=2000)
    expect(page.get_by_role("region", name="Naughty’s List")).to_contain_text("Pending Guest", timeout=2000)
    fit(); shot("opened-exchange-rosters")
    nav = page.locator(".tabbar" if size["width"] < 960 else ".sidebar__nav")
    nav.get_by_role("link", name="Exchanges", exact=True).click()
    expect(page).to_have_url(BASE + "/exchanges")
    expect(page.get_by_role("heading", name="My exchanges")).to_be_visible(timeout=2000)
    expect(page.locator(".exchange-roster-card")).to_be_visible(timeout=2000)
    expect(page.locator(".xpage")).to_have_count(0)
    page.wait_for_timeout(200)  # Let intercepted requests reach the mock.
    assert state["views"] - before_reads == 1, "Overlapping exchange refreshes must share one request"
    state["hold_view"] = False
    for pending, headers in state["pending"]:
        fulfill_view(pending, headers, {**VIEW, "participants": VIEW["participants"] + [{"id": "test-pending-member", "name": "Pending Guest", "is_organizer": False, "takes_part": True, "wish_count": 0, "pending": True}], "my_wishlist": state["wishes"]})
    state["pending"].clear()
    state["roster_confirmed"] = True
    page.goto(BASE + "/p/" + TOKEN)
    expect(page.get_by_role("heading", name="Exchange progress")).to_be_visible()
    spa("/exchanges")
    expect(page.get_by_role("region", name="Santa’s List")).to_contain_text("Pending Guest")
    expect(page.get_by_role("region", name="Santa’s List")).to_contain_text("2 confirmed")
    before_unchanged = state.get("unchanged_views", 0)
    page.evaluate("window.dispatchEvent(new Event('santaclaude:device-change'))")
    page.wait_for_timeout(200)
    assert state.get("unchanged_views", 0) > before_unchanged, "Unchanged exchange response was not conditional"
    expect(page.get_by_role("region", name="Naughty’s List")).to_contain_text("0 unconfirmed")
    state["test_roster"] = False
    page.goto(BASE + "/p/" + TOKEN + "/manage")
    expect(page.get_by_role("region", name="Santa’s List")).to_have_count(0)
    overview=page.get_by_role("region",name="Link delivery overview")
    expect(overview.get_by_role("button",name="Retry unsent links (1)")).to_be_enabled()
    overview.get_by_role("button",name="Retry unsent links (1)").click()
    overview.get_by_role("button",name="Confirm retry").click()
    expect(overview.get_by_text("1 queued",exact=False)).to_be_visible()
    expect(overview.get_by_role("button",name="Retry unsent links (0)")).to_be_disabled()
    overview.get_by_role("button",name="Everyone").click()
    expect(overview.get_by_text("Queued",exact=True)).to_be_visible()
    expect(overview.get_by_role("button",name="Everyone")).to_have_attribute("aria-pressed","true")
    assert state["retried"]
    fit(); shot("delivery-overview")
    page.get_by_role("button", name="Edit photo for Test Guest").click()
    expect(page.get_by_text("Add secret picture", exact=True)).to_be_visible()
    secret_png = page.evaluate("() => { const c=document.createElement('canvas'); c.width=c.height=768; const x=c.getContext('2d'); const gradient=x.createLinearGradient(0,0,768,768); gradient.addColorStop(0,'#1a6245'); gradient.addColorStop(1,'#da945c'); x.fillStyle=gradient; x.fillRect(0,0,768,768); for(let i=0;i<600;i++){x.fillStyle=`hsl(${i*137%360} 40% 55%)`; x.fillRect(i*127%768,i*53%768,8,8);} return c.toDataURL().split(',')[1]; }")
    # The alternate encoder must work if toBlob is unavailable or fails.
    page.evaluate("() => { HTMLCanvasElement.prototype.toBlob = callback => callback(null); }")
    page.get_by_label("Upload secret picture for Test Guest").set_input_files({"name": "secret.png", "mimeType": "image/png", "buffer": base64.b64decode(secret_png)})
    expect(page.get_by_text("Replace secret picture", exact=True)).to_be_visible()
    assert state["secret"] and state["secret"] != state["photo"]
    assert page.locator(".secret-photo img").evaluate("(e)=>e.naturalWidth===768"), "Secret picture should retain full 768px target resolution"
    assert len(base64.b64decode(state["secret"].split(",",1)[1])) > 18432, "Detailed reveal photo should exceed legacy budget"
    previous_secret = state["secret"]
    # Both native JPEG encoders fail. Tap the real input and replace the existing image.
    page.evaluate("() => { HTMLCanvasElement.prototype.toDataURL = () => 'data:,'; }")
    picker = page.get_by_label("Upload secret picture for Test Guest")
    with page.expect_file_chooser() as chooser:
        picker.click()
    chooser.value.set_files({"name": "replacement.png", "mimeType": "image/png", "buffer": base64.b64decode(png)})
    expect(page.get_by_text("Replace secret picture", exact=True)).to_be_visible()
    expect(page.locator(".secret-photo img")).not_to_have_attribute("src", previous_secret)
    assert state["secret"] and state["secret"] != previous_secret
    assert state["secret"].startswith("data:image/jpeg;base64,/9j/") and len(base64.b64decode(state["secret"].split(",",1)[1])) <= 262144
    page.keyboard.press("Escape")
    expect(page.locator(".profile-photo__button img")).to_have_attribute("src", state["photo"])
    state["drawn"] = True
    page.goto(BASE + "/p/" + TOKEN + "/match")
    assert page.locator("html").evaluate("(e)=>e.classList.contains('match-chrome')")
    expect(page.locator('meta[name="theme-color"]')).to_have_attribute("content","#08251c")
    assert page.evaluate("getComputedStyle(document.body).backgroundColor === 'rgb(8, 37, 28)'") if page.evaluate("innerWidth < 960") else True
    gift = page.get_by_test_id("match-gift")
    expect(gift).to_be_visible()
    expect(page.get_by_role("button",name="Unwrap My Match")).to_have_count(1)
    expect(page.get_by_role("button",name="Reveal without dragging")).to_have_count(0)
    expect(page.locator(".tag__portrait")).to_have_count(0)
    assert state["reveal_reads"] == 0, "Secret picture fetched before tapping gift"
    art = page.locator("img.unwrap__scene-art")
    expect(art).to_have_attribute("src", "/img/unwrap-aura-approved.webp")
    expect(art).to_have_js_property("complete",True)
    assert art.evaluate("(e)=>e.naturalWidth===709 && e.naturalHeight===1243")
    assert art.evaluate("(e)=>Math.abs(e.getBoundingClientRect().width/e.getBoundingClientRect().height-709/1243)<.02")
    assert page.locator(".unwrap__nav .wordmark").evaluate("(e)=>{const shared=document.querySelector('.topbar .wordmark'); const a=getComputedStyle(e),b=getComputedStyle(shared);return ['fontFamily','fontSize','fontWeight','letterSpacing'].every(k=>a[k]===b[k]);}"), "Reveal wordmark must match the shared site wordmark"
    assert page.locator(".unwrap--peeling").evaluate("(e)=>Math.abs(e.getBoundingClientRect().height-innerHeight)<3")
    expect(page.locator(".unwrap__instruction,.unwrap__skip,.unwrap__gesture")).to_have_count(0)
    shot("wrapped-match")
    if label == "phone": print("REVEAL_REVIEW_SEALED:" + base64.b64encode(page.screenshot(type="jpeg", quality=62, scale="css")).decode())
    # Navigation and scenery are not the gift activation target.
    page.locator(".unwrap__scene").click(position={"x":5,"y":5})
    expect(page.locator(".tag__name")).to_have_count(0)
    assert state["reveal_reads"] == 0
    if label == "phone":
        gift.click()
    else:
        gift.focus()
        gift.press("Enter")
    expect(page.locator(".unwrap__frame")).to_be_visible()
    expect(page.locator(".tag__name")).to_have_text("Secret Recipient")
    expect(page.locator(".tag__portrait img")).to_be_visible()
    expect(page.locator(".tag__portrait img")).to_have_attribute("src", state["secret"])
    assert state["reveal_reads"] == 1
    fit()
    if label == "phone":
        page.wait_for_function("""() => {
          const card=document.querySelector('.unwrap__result');
          const r=card.getBoundingClientRect();
          return r.bottom <= (window.visualViewport?.height || innerHeight)-12
            && [...card.querySelectorAll('.unwrap__action')].every(a=>a.getBoundingClientRect().height>=44);
        }""")
    shot("photo-match")
    if label == "phone":
        page.locator(".unwrap").scroll_into_view_if_needed()
        page.evaluate("window.scrollTo(0,0)")
        print("REVEAL_REVIEW_OPENED:" + base64.b64encode(page.screenshot(type="jpeg", quality=62, scale="css")).decode())
    # The wishlist is opened only via the recipient card; no duplicate section below shipping.
    expect(page.locator("#recipient-wishlist")).to_have_count(0)
    expect(page.get_by_text("Secret's wishlist",exact=True)).to_have_count(0)
    expect(page.get_by_role("button",name="Mark Blue mug as purchased")).to_have_count(0)
    page.get_by_role("button",name="View Secret's Wishlist").click()
    expect(page.get_by_role("dialog",name="Secret's wishlist")).to_be_visible()
    # Purchase controls and recipient address remain private, and address is fetched only on request.
    expect(page.get_by_role("button", name="Mark Blue mug as purchased")).to_be_visible()
    assert state.get("shipping_reads",0) == 0
    page.get_by_role("button", name="Mark Blue mug as purchased").click()
    expect(page.get_by_role("button", name="Mark Blue mug as not purchased")).to_have_attribute("aria-pressed","true")
    fit(); shot("gift-purchased")
    page.get_by_role("dialog",name="Secret's wishlist").get_by_role("button",name="Close",exact=True).click()
    expect(page.get_by_role("dialog",name="Secret's wishlist")).to_have_count(0)
    page.get_by_role("button", name="Check shipping address").click()
    expect(page.get_by_text("Synthetic PO Box 456",exact=True)).to_be_visible()
    assert state["shipping_reads"] == 1
    fit(); shot("recipient-shipping")
    page.get_by_role("button", name="Hide address").click()
    expect(page.get_by_text("Synthetic PO Box 456",exact=True)).to_have_count(0)
    page.get_by_role("button",name="View Secret's Wishlist").click()
    expect(page.get_by_role("dialog",name="Secret's wishlist")).to_be_visible()
    page.get_by_role("button", name="Mark Blue mug as not purchased").click()
    expect(page.get_by_role("button", name="Mark Blue mug as purchased")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.get_by_role("dialog",name="Secret's wishlist")).to_have_count(0)
    # View My Match must open the recipient card without replaying or flashing
    # the sealed gift, even after a full page load and during a slow photo read.
    page.goto(BASE + "/p/" + TOKEN)
    state["hold_reveal"] = True
    page.evaluate("""() => {
      window.giftFlashed=false;
      window.revealObserver=new MutationObserver(records=>{
        for(const r of records) for(const n of r.addedNodes)
          if(n.nodeType===1 && (n.matches('[data-testid="match-gift"]') || n.querySelector('[data-testid="match-gift"]')))
            window.giftFlashed=true;
      });
      window.revealObserver.observe(document.body,{childList:true,subtree:true});
    }""")
    page.get_by_role("link",name="View My Match",exact=True).click()
    expect(page).to_have_url(BASE+"/p/"+TOKEN+"/match?view=match")
    expect(page.locator(".unwrap__result .tag__name")).to_have_text("Secret Recipient")
    expect(page.get_by_test_id("match-gift")).to_have_count(0)
    expect(page.locator(".unwrap__portrait img")).to_have_count(0)
    for _ in range(100):
        if state.get("held_reveal"): break
        page.wait_for_timeout(50)
    assert state.get("held_reveal"), "Direct view did not request the chosen portrait"
    held, headers = state.pop("held_reveal")
    state["hold_reveal"] = False
    held.fulfill(headers=headers,body=json.dumps(state["secret"]),content_type="application/json")
    expect(page.locator(".unwrap__portrait img")).to_have_attribute("src",state["secret"])
    assert not page.evaluate("window.giftFlashed"), "Gift flashed during direct match navigation"
    page.evaluate("window.revealObserver.disconnect()")
    page.reload()
    expect(page.locator(".unwrap__result .tag__name")).to_have_text("Secret Recipient")
    expect(page.locator(".unwrap__portrait img")).to_have_attribute("src",state["secret"])
    expect(page.get_by_test_id("match-gift")).to_have_count(0)
    fit(); shot("direct-match")
    state["sender_ready"] = False
    page.goto(BASE + "/p/" + TOKEN + "/details")
    expect(page.get_by_text("Email sending is not configured yet.", exact=False)).to_be_visible()
    expect(page.get_by_role("checkbox", name="Remind unconfirmed participants")).to_be_disabled()
    expect(page.get_by_role("checkbox", name="Remind participants to make a wishlist")).to_be_disabled()
    expect(page.get_by_role("checkbox", name="Allow reminder emails for me")).to_be_enabled()
    state["sender_ready"] = True
    page.reload()
    expect(page.get_by_role("checkbox", name="Remind unconfirmed participants")).to_be_enabled()
    expect(page.get_by_role("checkbox", name="Remind participants to make a wishlist")).to_be_enabled()
    state["sender_ready"] = False
    page.get_by_role("button", name="Share a shipping address").click()
    page.get_by_label("Mailing address",exact=True).fill("Synthetic PO Box 123")
    expect(page.get_by_role("button",name="Share address",exact=True)).to_be_disabled()
    page.get_by_label("I agree to share this address",exact=False).check()
    page.get_by_role("button",name="Share address",exact=True).click()
    expect(page.get_by_text("Synthetic PO Box 123",exact=True)).to_be_visible()
    fit(); shot("own-shipping")
    page.once("dialog",lambda dialog:dialog.accept())
    page.get_by_role("button",name="Remove address",exact=True).click()
    expect(page.get_by_role("button",name="Share a shipping address")).to_be_visible()
    assert state["own_shipping"] is None
    page.goto(BASE + "/p/" + TOKEN + "/manage")
    page.get_by_role("button",name="Invite late participants",exact=True).click()
    page.get_by_role("dialog",name="Invite late participants").locator("textarea").fill("Late Alex")
    expect(page.get_by_role("button",name="Create personal invitations")).to_be_disabled()
    page.get_by_role("dialog",name="Invite late participants").locator("textarea").fill("Late Alex\nLate Jamie\nLate Taylor")
    page.get_by_role("button",name="Create personal invitations").click()
    expect(page.get_by_role("button",name="Copy late invite for Late Alex")).to_be_visible()
    expect(page.get_by_role("button",name="Draw late group")).to_be_disabled()
    fit(); shot("late-group-pending")
    for p in state["late_people"]: p["pending"]=False; p["claim_code"]=None
    page.reload()
    expect(page.get_by_role("button",name="Draw late group")).to_be_enabled()
    page.once("dialog",lambda dialog:dialog.accept())
    page.get_by_role("button",name="Draw late group").click()
    expect(page.get_by_role("button",name="Invite late participants",exact=True)).to_be_visible()
    assert state["late_round"] is None
    state["late_people"] = []
    page.goto(BASE + "/gifts")
    page.get_by_role("button",name="Shop other stores").click()
    page.get_by_label("What are you looking for?",exact=True).fill("coffee & tea")
    expect(page.get_by_role("link",name="Search Target")).to_have_attribute("href","https://www.target.com/s?searchTerm=coffee+%26+tea")
    expect(page.get_by_role("link",name="Search Etsy")).to_have_attribute("rel","noopener noreferrer")
    fit(); shot("retailer-search")
    page.keyboard.press("Escape")
    # A new draw in the same running app must not inherit the old reveal.
    reads_before_redraw = state["reveal_reads"]
    DRAW_AT = TODAY + "T13:00:00Z"
    spa("/p/" + TOKEN + "/match")
    page.evaluate("window.dispatchEvent(new Event('santaclaude:device-change'))")
    expect(page.get_by_test_id("match-gift")).to_be_visible()
    expect(page.get_by_role("button",name="Unwrap My Match")).to_have_count(1)
    expect(page.locator(".tag__name")).to_have_count(0)
    assert state["reveal_reads"] == reads_before_redraw, "New draw inherited old reveal"
    state["drawn"] = False
    page.goto(BASE + "/p/" + TOKEN + "/profile")
    page.get_by_role("button", name="Edit photo for Test Guest").click()
    page.get_by_role("button", name="Remove photo").click()
    expect(page.locator(".profile-photo__button img")).to_have_count(0)
    assert state["photo"] is None
    for path, selector in [("/exchanges", ".x-card"), ("/people", ".people-page .panel"), ("/wishes", ".wishlist-page"), ("/settings", ".settings"), ("/privacy", ".privacy-page"), ("/signin", ".signin")]:
        spa(path)
        expect(page.locator(selector).first).to_be_visible()
        fit(); shot(path[1:])
    state["offline"] = True
    page.goto(BASE + "/p/" + TOKEN)
    expect(page.get_by_role("button",name="Try again",exact=True)).to_be_visible()
    state["offline"] = False
    page.get_by_role("button",name="Try again",exact=True).click()
    expect(page.get_by_role("heading",name="Mock Christmas",exact=True)).to_be_visible()
    state["offline"] = True
    spa("/ready/" + TOKEN)
    expect(page.get_by_role("heading", name="Couldn't load your exchange")).to_be_visible()
    expect(page.get_by_role("heading", name="All Set!")).to_have_count(0)
    spa("/people")
    # Force a refresh after switching the mock offline.
    page.evaluate("window.dispatchEvent(new Event('santaclaude:device-change'))")
    expect(page.get_by_text("Some exchanges could not be loaded.", exact=False)).to_be_visible()
    # Pending email can enter Home, but is never treated as a verified identity.
    state["offline"] = False
    page.goto(BASE + "/signin?mode=create")
    page.get_by_label("Email", exact=True).fill("pending@example.com")
    page.get_by_label("Password", exact=True).fill("test-password-123")
    page.get_by_label("Confirm password", exact=True).fill("test-password-123")
    page.get_by_role("button", name="Create account", exact=True).click()
    expect(page).to_have_url(BASE + "/home")
    expect(page.locator(".home__hello--festive")).to_be_visible()
    # Only the exchange this device opened itself is listed; nothing imported for the email.
    expect(page.locator(".hx-row")).to_have_count(1)
    assert state["account_imports"] == 0, "Unverified email triggered a private membership lookup"
    assert page.evaluate("!localStorage.getItem('santaclo:session') && !sessionStorage.getItem('santaclo:session')")
    page.get_by_role("button", name="Your menu").click()
    menu = page.locator(".avatar .menu")
    expect(menu.locator(".menu__title")).to_have_text("pending@example.com")
    expect(page.locator(".avatar__circle")).to_have_text("P")
    expect(menu.get_by_role("link", name="Email verification pending", exact=False)).to_be_visible()
    expect(menu.get_by_role("link", name="Sign in", exact=True)).to_have_count(0)
    expect(menu.get_by_role("link", name="Create account", exact=False)).to_have_count(0)
    expect(menu.get_by_role("button", name="Exit account setup", exact=False)).to_be_visible()
    shot("pending-email-menu")
    menu.get_by_role("link", name="Email verification pending", exact=False).click()
    expect(page.get_by_role("button", name="Resend verification email")).to_be_visible()
    page.get_by_role("button", name="Resend verification email").click()
    expect(page.get_by_text("If confirmation is pending, a new link has been sent.", exact=False)).to_be_visible()
    assert state["resends"] == 1
    fit(); shot("pending-email-settings")
    page.get_by_role("button", name="Exit account setup").click()
    expect(page).to_have_url(BASE + "/home")
    assert page.evaluate("sessionStorage.getItem('santaclo:pending-email')") is None
    page.goto(BASE + "/signin")
    page.get_by_label("Email", exact=True).fill("pending@example.com")
    page.get_by_label("Password", exact=True).fill("test-password-123")
    page.locator("form").get_by_role("button", name="Sign in", exact=True).click()
    expect(page.get_by_role("heading", name="Verify your email")).to_be_visible()
    expect(page).to_have_url(BASE + "/signin")
    expect(page.get_by_text("You are not signed in.", exact=False)).to_be_visible()
    assert state["account_imports"] == 0
    assert page.evaluate("!localStorage.getItem('santaclo:session') && !sessionStorage.getItem('santaclo:session')")
    page.get_by_role("button", name="Resend verification email").click()
    expect(page.locator(".signin").get_by_role("status")).to_contain_text("a new link has been sent")
    shot("signin-verification")
    state["confirmed"] = True
    page.get_by_role("button", name="Back to sign in").click()
    page.get_by_label("Email", exact=True).fill("pending@example.com")
    page.get_by_label("Password", exact=True).fill("test-password-123")
    page.locator("form").get_by_role("button", name="Sign in", exact=True).click()
    expect(page).to_have_url(BASE + "/home")
    expect(page.locator(".hx-row")).to_be_visible()
    assert state["account_imports"] > 0
    page.reload()
    expect(page.locator(".hx-row")).to_be_visible()
    page.get_by_role("button", name="Your menu").click()
    expect(page.get_by_role("button", name="Sign out", exact=False)).to_be_visible()
    expect(page.locator(".avatar .menu").get_by_role("link", name="Email verification pending", exact=False)).to_have_count(0)
    assert page.evaluate("!!localStorage.getItem('santaclo:session') && !sessionStorage.getItem('santaclo:pending-email')")
    page.evaluate("localStorage.setItem(\'santaclaude:name\', \'German Example\'); window.dispatchEvent(new Event(\'santaclaude:device-change\'))")
    expect(page.locator(".avatar__circle")).to_have_text("G")
    shot("verified-signin")

    # The authenticated wishlist is retrieved from the account, not browser storage.
    page.goto(BASE + "/wishes")
    page.get_by_role("radio", name="Personal (private)").click()
    expect(page.get_by_text("Your private list syncs across devices when signed in.", exact=False)).to_be_visible()
    page.get_by_role("button", name="Add an item", exact=True).first.click()
    page.get_by_label("What would you like?").fill("Cloud wishlist gift")
    page.get_by_role("button", name="Add to wishlist", exact=True).click()
    expect(page.get_by_role("button", name="Edit Cloud wishlist gift")).to_be_visible()
    assert state["cloud_personal"]["items"][0]["title"] == "Cloud wishlist gift"
    page.evaluate("() => { for (const k of Object.keys(localStorage)) if (k.startsWith('santaclo:personal:account:')) localStorage.removeItem(k); }")
    page.reload()
    page.get_by_role("radio", name="Personal (private)").click()
    expect(page.get_by_role("button", name="Edit Cloud wishlist gift")).to_be_visible()
    # Simulate a second device modifying the server revision while the editor is open.
    page.get_by_role("button", name="Edit Cloud wishlist gift").click()
    state["cloud_personal"]["revision"] = str(uuid.uuid4())
    page.get_by_label("What would you like?").fill("Conflicting edit")
    page.get_by_role("button", name="Save changes", exact=True).click()
    expect(page.get_by_role("dialog").get_by_text("Your wishlist changed on another device.", exact=False)).to_be_visible()
    assert state["cloud_personal"]["items"][0]["title"] == "Cloud wishlist gift"
    page.keyboard.press("Escape")
    page.get_by_role("button", name="Refresh wishlist").click()
    expect(page.get_by_role("button", name="Edit Cloud wishlist gift")).to_be_visible()
    shot("synced-personal-wishlist")

    page.goto(BASE + "/exchanges")
    expect(page.locator(".x-card")).to_be_visible()
    page.goto(BASE + "/p/" + TOKEN)
    page.get_by_role("button", name="More options").click()
    page.once("dialog", lambda dialog: dialog.accept())
    page.get_by_role("button", name="Remove exchange", exact=True).click()
    expect(page).to_have_url(BASE + "/exchanges")
    expect(page.get_by_role("heading", name="No exchanges yet")).to_be_visible()
    assert state["account_hidden"]
    imports_before_refresh = state["account_imports"]
    page.evaluate("() => { for (const k of Object.keys(localStorage)) if (k.startsWith('santaclo:hidden-device-exchange:')) localStorage.removeItem(k); }")
    page.reload()
    page.wait_for_function("() => document.querySelector('.empty-card h3')?.textContent === 'No exchanges yet'")
    # Wait for the server account import, without relying on device fingerprints.
    expect(page.locator(".x-card")).to_have_count(0)
    page.wait_for_timeout(700)
    assert state["account_imports"] > imports_before_refresh
    expect(page.locator(".x-card")).to_have_count(0)
    page.goto(BASE + "/p/" + TOKEN)
    expect(page.get_by_role("heading", name="Mock Christmas", exact=True)).to_be_visible()
    page.wait_for_timeout(100)
    assert not state["account_hidden"]
    page.goto(BASE + "/exchanges")
    expect(page.locator(".x-card")).to_be_visible()
    # Household profile create/edit/delete uses verified account RPCs, not exchange membership.
    page.goto(BASE + "/wishes#personal")
    page.get_by_role("button",name="Open family profiles").click()
    page.get_by_role("button",name="Add profile",exact=True).click()
    page.get_by_label("Name or nickname",exact=True).fill("Synthetic family")
    expect(page.get_by_role("button",name="Save profile",exact=True)).to_be_disabled()
    page.get_by_label("I have permission to keep this private gift list.",exact=False).check()
    page.get_by_role("button",name="Save profile",exact=True).click()
    expect(page.get_by_role("heading",name="Synthetic family's wishlist")).to_be_visible()
    page.get_by_role("button",name="Add family wishlist item").click()
    page.get_by_label("What would you like?",exact=False).fill("Family gift")
    page.get_by_role("dialog",name="Add to your wishlist").get_by_role("button",name="Add to wishlist",exact=False).click()
    expect(page.get_by_role("button",name="Edit Family gift")).to_be_visible()
    assert state["family_profiles"][0]["items"][0]["title"] == "Family gift"
    fit(); shot("family-profile")
    page.get_by_role("button",name="Rename profile").click()
    page.get_by_label("Name or nickname",exact=True).fill("Renamed family")
    page.get_by_role("button",name="Save profile",exact=True).click()
    expect(page.get_by_role("heading",name="Renamed family's wishlist")).to_be_visible()
    page.once("dialog",lambda dialog:dialog.accept())
    page.get_by_role("button",name="Delete profile").click()
    expect(page.get_by_text("No family profiles yet.",exact=True)).to_be_visible()
    assert state["family_profiles"] == []
    page.goto(BASE + "/settings")
    expect(page.get_by_role("heading",name="Settings",exact=True)).to_be_visible()
    expect(page.get_by_role("heading",name="Recover exchanges by phone")).to_have_count(0)
    expect(page.get_by_role("button",name="Text me a verification code")).to_have_count(0)
    # Verified organizer chooses a phone contact without verifying that number.
    page.goto(BASE + "/quick")
    page.get_by_label("Exchange Name").fill("Mock Christmas")
    page.get_by_label("Your Name").fill("Test Guest")
    email_radio=page.get_by_role("radio",name="Email",exact=True)
    sms_radio=page.get_by_role("radio",name="Text message")
    email_radio.focus()
    page.keyboard.press("ArrowRight")
    expect(sms_radio).to_be_focused()
    expect(sms_radio).to_have_attribute("aria-checked","true")
    expect(email_radio).to_have_attribute("tabindex","-1")
    expect(page.get_by_text("Automatic text messages are not available.",exact=True)).to_be_visible()
    page.get_by_label("Your mobile number").fill("5552014478")
    page.get_by_role("button", name="Create Exchange", exact=False).click()
    expect(page).to_have_url(BASE + "/ready/" + TOKEN)
    assert state.get("owned_create"), "Signed-in SMS exchange was not account-bound"
    before_import = state["account_imports"]
    page.goto(BASE + "/home")
    expect(page.locator(".hx-row")).to_be_visible()
    assert state["account_imports"] > before_import
    # Compact viewport and keyboard disclosure controls.
    if size["width"] < 960:
        page.set_viewport_size({"width":320,"height":568})
        page.goto(BASE+"/quick")
        expect(page.get_by_label("Exchange Name")).to_be_visible()
        page.get_by_role("radio",name="Text message").click()
        fit(); shot("compact-quick-sms")
        page.set_viewport_size(size)
    page.goto(BASE+"/home")
    menu_trigger=page.get_by_role("button",name="Your menu")
    menu_trigger.focus(); page.keyboard.press("Enter")
    expect(menu_trigger).to_have_attribute("aria-expanded","true")
    page.keyboard.press("Escape")
    expect(menu_trigger).to_have_attribute("aria-expanded","false")
    expect(menu_trigger).to_be_focused()
    # Signed-in landing (the screenshot-reported variant).
    page.goto(BASE + "/")
    expect(page.get_by_role("link", name="Open Home")).to_be_visible()
    if size["width"] < 960:
        for width,height in [(375,667),(390,700),(390,844),(430,932)]:
            page.set_viewport_size({"width":width,"height":height})
            page.wait_for_function("""() => {
              const screen=document.querySelector('.entry-screen--continuous');
              if (!screen) return false;
              const brand=screen.querySelector('.entry-screen__brand img');
              const body=screen.querySelector('.entry-screen__body');
              const gifts=screen.querySelector('.entry-screen__gifts');
              const a=brand.getBoundingClientRect(), b=body.getBoundingClientRect(), c=gifts.getBoundingClientRect();
              const outer=screen.getBoundingClientRect();
              return brand.complete && gifts.complete && outer.top<=1 && outer.bottom>=innerHeight-1
                && Math.abs(b.top-a.bottom)<=2 && Math.abs(c.top-b.bottom)<=2
                && getComputedStyle(brand).maskImage.includes('gradient')
                && getComputedStyle(gifts).maskImage.includes('gradient')
                && Math.abs(a.width/a.height-780/484)<.03
                && [...screen.querySelectorAll('.entry-screen__actions a,.entry-screen__links button')].every(el=>el.getBoundingClientRect().bottom<=innerHeight+1);
            }""", timeout=5000)
            fit(); shot(f"signed-in-splash-{width}x{height}")
        page.set_viewport_size(size)
        page.evaluate("window.scrollTo(0,0)")
        print("SIGNED_IN_LANDING_REVIEW:"+base64.b64encode(page.screenshot(type="jpeg",quality=70,scale="css")).decode())
    if size["width"] >= 960:
        for width, height in [(1440, 900), (1366, 600), (1024, 500), (800, 450)]:
            page.set_viewport_size({"width": width, "height": height})
            entry_fits()
            shot(f"signed-in-splash-{width}x{height}")
        page.set_viewport_size(size)
    assert not errors, errors
    context.close()
    print(f"{label}: mocked browser smoke passed")

if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch()
        run(browser, "phone", {"width": 390, "height": 844})
        run(browser, "desktop", {"width": 1440, "height": 900})
        browser.close()

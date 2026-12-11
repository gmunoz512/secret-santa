"""Isolated WebKit mobile reveal regression. No production writes or reads."""
import hashlib
import json
from io import BytesIO
from PIL import Image
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from browser_smoke import VIEW, BASE, TOKEN, TODAY

OUT=Path("browser-smoke-screens")
OUT.mkdir(exist_ok=True)
PORTRAIT=None
PROFILE=None
REVISION=hashlib.sha256(b"webkit-reveal").hexdigest()
view={**VIEW,"exchange":{**VIEW["exchange"],"status":"drawn","drawn_at":TODAY+"T12:00:00Z","name":"Christmas 2026"},"giftee":{"name":"Jordan","photo":None,"wishlist":[],"thread":[]},"santa":{"thread":[]}}
reads=[]
def route_handler(route):
    url=urlsplit(route.request.url)
    if url.hostname=="127.0.0.1": return route.continue_()
    headers={"access-control-allow-origin":BASE,"access-control-allow-methods":"POST, OPTIONS","access-control-allow-headers":"*"}
    if route.request.method=="OPTIONS":return route.fulfill(status=204,headers=headers)
    fn=url.path.rsplit("/",1)[-1]
    if fn=="get_my_view_snapshot":
        if route.request.post_data_json.get("p_revision")==REVISION:return route.fulfill(headers=headers,json={"kind":"unchanged","revision":REVISION})
        return route.fulfill(headers=headers,json={"kind":"full","revision":REVISION,"view":view})
    if fn=="get_my_view":return route.fulfill(headers=headers,json=view)
    if fn=="get_participant_reveal_photo":
        reads.append(fn)
        return route.fulfill(headers=headers,body=json.dumps(PORTRAIT),content_type="application/json")
    return route.fulfill(headers=headers,body="null",content_type="application/json")
with sync_playwright() as p:
    browser=p.webkit.launch()
    context=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,device_scale_factor=2,reduced_motion="reduce",service_workers="block")
    context.route("**/*",route_handler)
    page=context.new_page()
    page.goto(BASE)
    PORTRAIT=page.evaluate("""() => {const c=document.createElement("canvas");c.width=c.height=120;const ctx=c.getContext("2d");ctx.fillStyle="#a5262d";ctx.fillRect(0,0,120,120);return c.toDataURL("image/jpeg");}""")
    PROFILE=page.evaluate("""() => {const c=document.createElement("canvas");c.width=c.height=120;const ctx=c.getContext("2d");ctx.fillStyle="#284e81";ctx.fillRect(0,0,120,120);return c.toDataURL("image/jpeg");}""")
    view["giftee"]["photo"]=PROFILE
    assert PORTRAIT != PROFILE
    page.goto(BASE+"/p/"+TOKEN+"/match")
    assert page.locator("html").evaluate("(e)=>e.classList.contains('match-chrome')")
    expect(page.locator('meta[name="theme-color"]')).to_have_attribute("content","#08251c")
    assert page.evaluate("getComputedStyle(document.body).backgroundColor === 'rgb(8, 37, 28)'") if page.evaluate("innerWidth < 960") else True
    back=page.get_by_role("link",name="Back to exchange")
    expect(back).to_have_attribute("href","/p/"+TOKEN)
    expect(page.locator(".unwrap__nav a")).to_have_count(2)
    expect(page.locator(".unwrap__nav").get_by_role("link",name="My exchanges")).to_have_count(0)
    assert page.locator(".unwrap__brand").evaluate("""e=>{
      const a=e.getBoundingClientRect(), b=e.closest('.unwrap__nav').getBoundingClientRect();
      return Math.abs((a.left+a.right-b.left-b.right)/2)<2;
    }"""), "Brand must stay centered with one navigation icon"
    gift=page.get_by_test_id("match-gift")
    expect(gift).to_be_visible()
    expect(page.get_by_role("button",name="Unwrap My Match")).to_have_count(1)
    expect(page.locator(".unwrap__instruction,.unwrap__skip,.unwrap__gesture")).to_have_count(0)
    art=page.locator("img.unwrap__scene-art")
    expect(art).to_have_js_property("complete",True)
    assert art.evaluate("(e)=>e.naturalWidth===709 && e.naturalHeight===1243")
    assert art.evaluate("(e)=>Math.abs(e.getBoundingClientRect().width/e.getBoundingClientRect().height-709/1243)<.02")
    assert page.locator(".unwrap--peeling").evaluate("(e)=>Math.abs(e.getBoundingClientRect().height-innerHeight)<3")
    assert page.locator(".unwrap__nav .wordmark").evaluate("(e)=>{const shared=document.querySelector('.topbar .wordmark'); const a=getComputedStyle(e),b=getComputedStyle(shared);return ['fontFamily','fontSize','fontWeight','letterSpacing'].every(k=>a[k]===b[k]);}"), "Reveal wordmark must match the shared site wordmark"
    assert gift.evaluate("(e)=>getComputedStyle(e,'::before').animationName==='none'"), "Reduced motion must disable the expanding aura"
    page.emulate_media(reduced_motion="no-preference")
    assert gift.evaluate("(e)=>getComputedStyle(e,'::before').animationName==='gift-radiate'")
    assert gift.evaluate("(e)=>getComputedStyle(e,'::before').animationIterationCount==='infinite'")
    assert gift.evaluate("(e)=>getComputedStyle(e,'::after').animationName==='gift-breathe'")
    assert gift.evaluate("(e)=>getComputedStyle(e,'::before').pointerEvents==='none'")
    bounds_before=art.bounding_box()
    page.wait_for_timeout(350)
    assert art.bounding_box()==bounds_before, "The artwork must not grow or shift with the aura"
    page.emulate_media(reduced_motion="reduce")
    assert not reads
    page.screenshot(path=str(OUT/"webkit-01-sealed.png"))
    import base64
    print("WEBKIT_REVIEW_SEALED:"+base64.b64encode(page.screenshot(type="jpeg",quality=65,scale="css")).decode())
    gift.tap()
    expect(page.locator(".unwrap__result .tag__name")).to_have_text("Jordan")
    expect(page.locator(".unwrap__frame")).to_be_visible()
    expect(page.locator(".unwrap__santa-divider img")).to_have_attribute("src","/img/roster-santa-latino.svg")
    expect(page.locator(".unwrap__santa-divider img")).to_have_js_property("complete",True)
    expect(page.locator(".unwrap__portrait img")).to_have_attribute("src",PORTRAIT)
    assert page.locator(".unwrap__portrait img").get_attribute("src") != PROFILE, "Chosen secret picture must override profile picture"
    expect(page.locator(".unwrap__result-holly")).to_have_js_property("complete",True)
    expect(page.locator(".unwrap__result-sprig")).to_have_js_property("complete",True)
    holly=page.locator(".unwrap__result-holly")
    assert holly.evaluate("(e)=>e.naturalWidth===550 && e.naturalHeight===125")
    assert page.evaluate("""async () => {
      const image=new Image(); image.src='/img/result-approved-holly.webp'; await image.decode();
      const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
      const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
      const a=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      return a.some((v,i)=>i%4===3 && v===0) && a.some((v,i)=>i%4===3 && v===255);
    }"""), "High-resolution holly must have real transparency"
    assert page.locator(".unwrap__landscape").evaluate("(e)=>getComputedStyle(e).backgroundImage.includes('result-approved-landscape.webp')")
    # Test the actual full card and both touch targets against short usable
    # viewport heights, not merely Playwright visibility (which permits scrolling).
    for width,height in [(320,568),(375,667),(390,700),(390,844),(430,932)]:
        page.set_viewport_size({"width":width,"height":height})
        page.evaluate("window.scrollTo(0,0)")
        page.wait_for_function("""() => {
          const card=document.querySelector('.unwrap__result');
          const photo=document.querySelector('.unwrap__portrait .initial');
          const links=[...card.querySelectorAll('.unwrap__action')];
          const b=card.getBoundingClientRect(), p=photo.getBoundingClientRect();
          const vh=window.visualViewport?.height || innerHeight;
          return b.top>=0 && b.left>=0 && b.right<=innerWidth+1 && b.bottom<=vh-12
            && p.width>=96 && Math.abs(p.width-p.height)<1 && links.length===2
            && links.every(a=>{
              const r=a.getBoundingClientRect();
              const border=card.querySelector('.unwrap__frame > path:last-child');
              const matrix=border.getScreenCTM().inverse();
              // The rectangular extremes of each action must fit inside the
              // inner gold outline, not just the SVG's bounding rectangle.
              const corners=[[r.left,r.top],[r.right,r.top],[r.left,r.bottom],[r.right,r.bottom]];
              return r.height>=44 && r.bottom<=vh-12 && b.bottom-r.bottom>=31
                && corners.every(([x,y])=>border.isPointInFill(new DOMPoint(x,y).matrixTransform(matrix)));
            });
        }""", timeout=5000)
        page.screenshot(path=str(OUT/f"webkit-fit-{width}x{height}.png"))
        # Compare real rendered pixels at the two previously visible panel
        # boundaries, on both sides of the card (away from the divider/art).
        edge=page.locator(".unwrap--revealed").evaluate("""e=>{
          const b=e.getBoundingClientRect(),n=e.querySelector('.unwrap__nav').getBoundingClientRect();
          const art=e.querySelector('.unwrap__landscape').getBoundingClientRect();
          return {top:n.bottom+scrollY,art:art.top+scrollY,bottom:b.bottom+scrollY};
        }""")
        rendered=Image.open(BytesIO(page.screenshot(full_page=True,scale="css",animations="disabled"))).convert("RGB")
        for y in (edge["top"],edge["art"],edge["bottom"]):
            y=round(y)
            for x in (2,width-3):
                before=rendered.getpixel((x,y-2))
                after=rendered.getpixel((x,y+2))
                assert max(abs(a-b) for a,b in zip(before,after))<=14, f"Visible artwork seam at {width}x{height}, ({x},{y}): {before} -> {after}"
        # Preserve the pine ground below the card, not a pale full-width strip.
        for x in (2,width//2,width-3):
            rgb=rendered.getpixel((x,round(edge["bottom"])-1))
            assert max(abs(a-b) for a,b in zip(rgb,(8,37,28)))<=12, f"Reveal canvas must end in pine, got {rgb}"
    page.set_viewport_size({"width":390,"height":844})
    page.evaluate("window.scrollTo(0,0)")
    assert page.locator(".unwrap__result-sprig").evaluate("(e)=>e.naturalWidth>100")
    expect(page.get_by_role("link",name="Message Jordan")).to_have_attribute("href","/p/"+TOKEN+"/chat")
    wishlist=page.get_by_role("button",name="View Jordan's Wishlist")
    expect(wishlist).to_be_visible()
    expect(page.get_by_text("Jordan hasn't added anything yet.",exact=False)).to_have_count(0)
    wishlist.tap()
    expect(page.get_by_role("dialog",name="Jordan's wishlist")).to_be_visible()
    expect(page.get_by_text("Jordan hasn't added anything yet.",exact=False)).to_be_visible()
    page.get_by_role("dialog",name="Jordan's wishlist").get_by_role("button",name="Close",exact=True).tap()
    expect(page.get_by_role("dialog",name="Jordan's wishlist")).to_have_count(0)
    expect(page.get_by_text("Jordan hasn't added anything yet.",exact=False)).to_have_count(0)
    assert len(reads)==1
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path=str(OUT/"webkit-04-result.png"))
    print("WEBKIT_REVIEW_RESULT:"+base64.b64encode(page.screenshot(type="jpeg",quality=65,scale="css")).decode())
    page.get_by_role("link",name="Back to exchange").tap()
    expect(page).to_have_url(BASE+"/p/"+TOKEN)
    expect(page.locator(".xcard")).to_be_visible()
    # Long exchange titles and the rounded header must not clip organizer
    # actions. Check real pointer hit testing, not merely DOM visibility.
    more=page.get_by_role("button",name="More options")
    expect(more).to_be_visible()
    for width,height in [(320,568),(375,667),(390,700),(430,932)]:
        page.set_viewport_size({"width":width,"height":height})
        page.evaluate("""() => {
          document.querySelector('.xcard__title').textContent='Santaclo Email Delivery Test 2026';
          window.scrollTo(0,0);
        }""")
        more.tap()
        panel=page.locator(".xcard__more .popover__panel")
        expect(panel).to_be_visible()
        expect(panel.locator(".menu__item")).to_have_count(5)
        assert page.locator(".xcard__banner").evaluate("(e)=>getComputedStyle(e).overflow==='hidden'")
        for item in panel.locator(".menu__item").all():
            item.scroll_into_view_if_needed()
            assert item.evaluate("""e=>{
              const r=e.getBoundingClientRect();
              const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
              return r.height>=44 && (hit===e||e.contains(hit));
            }"""), "Menu action must be physically tappable, not clipped by its parent"
        page.screenshot(path=str(OUT/f"webkit-exchange-menu-{width}x{height}.png"))
        if width==390:
            print("WEBKIT_EXCHANGE_MENU_REVIEW:"+base64.b64encode(page.screenshot(type="jpeg",quality=70,scale="css")).decode())
        page.keyboard.press("Escape")
        expect(panel).to_have_count(0)
    page.set_viewport_size({"width":390,"height":844})
    page.get_by_role("link",name="View My Match",exact=True).tap()
    expect(page.locator(".unwrap__result .tag__name")).to_have_text("Jordan")
    expect(page.get_by_test_id("match-gift")).to_have_count(0)
    expect(page.locator(".unwrap__nav a")).to_have_count(2)
    page.locator(".unwrap__nav .unwrap__brand").click()
    expect(page.locator('meta[name="theme-color"]')).to_have_attribute("content","#F5EFE4")
    assert not page.locator("html").evaluate("(e)=>e.classList.contains('match-chrome')")
    assert page.evaluate("getComputedStyle(document.body).backgroundColor === 'rgb(245, 239, 228)'")
    context.close()
    browser.close()
print("WebKit mobile: full-screen gift, tap and final stationery verified")

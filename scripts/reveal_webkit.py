"""Isolated WebKit mobile reveal regression. No production writes or reads."""
import hashlib
import json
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
    expect(page.get_by_test_id("match-scratch")).to_be_visible()
    expect(page.get_by_role("button",name="Unwrap My Match")).to_have_count(0)
    gift=page.locator("img.unwrap__art")
    expect(gift).to_have_js_property("complete",True)
    assert gift.evaluate("(e)=>e.naturalWidth>300")
    page.screenshot(path=str(OUT/"webkit-01-sealed.png"))
    parcel=page.get_by_test_id("match-scratch")
    expect(parcel).to_have_attribute("data-progress","0.000")
    assert page.locator(".unwrap__nav .wordmark").evaluate("(e)=>{const shared=document.querySelector('.topbar .wordmark'); const a=getComputedStyle(e),b=getComputedStyle(shared);return ['fontFamily','fontSize','fontWeight','letterSpacing'].every(k=>a[k]===b[k]);}"), "Reveal wordmark must match the shared site wordmark"
    expect(parcel.locator(".unwrap__paper")).to_have_css("clip-path","none")
    assert not reads
    page.screenshot(path=str(OUT/"webkit-02-started.png"))
    parcel.scroll_into_view_if_needed()
    b=parcel.bounding_box()
    assert b
    page.mouse.move(b["x"]+b["width"]*.10,b["y"]+b["height"]*.5)
    page.mouse.down()
    page.mouse.move(b["x"]+b["width"]*.55,b["y"]+b["height"]*.5,steps=18)
    page.mouse.up()
    expect(parcel.locator(".unwrap__tear")).to_have_count(2)
    assert parcel.locator(".unwrap__under-layer").evaluate("(e)=>getComputedStyle(e).clipPath.startsWith('polygon(')")
    expect(parcel.locator(".unwrap__paper")).to_have_css("clip-path","none")
    expect(parcel.locator(".unwrap__peek-name")).to_have_text("Jordan")
    expect(parcel.locator(".unwrap__peek-portrait img")).to_have_attribute("src",PORTRAIT)
    assert len(reads)==1
    assert 0.3<float(parcel.get_attribute("data-progress"))<0.8
    page.screenshot(path=str(OUT/"webkit-03-partial-tear.png"))
    import base64
    print("WEBKIT_REVIEW_TEAR:"+base64.b64encode(page.screenshot(type="jpeg",quality=65,scale="css")).decode())
    page.mouse.move(b["x"]+b["width"]*.10,b["y"]+b["height"]*.7)
    page.mouse.down()
    page.mouse.move(b["x"]+b["width"]*.85,b["y"]+b["height"]*.7,steps=24)
    page.mouse.up()
    expect(page.locator(".unwrap__result .tag__name")).to_have_text("Jordan")
    expect(page.locator(".unwrap__frame")).to_be_visible()
    expect(page.locator(".unwrap__portrait img")).to_have_attribute("src",PORTRAIT)
    assert page.locator(".unwrap__portrait img").get_attribute("src") != PROFILE, "Chosen secret picture must override profile picture"
    expect(page.locator(".unwrap__result-holly")).to_have_js_property("complete",True)
    expect(page.locator(".unwrap__result-sprig")).to_have_js_property("complete",True)
    assert page.locator(".unwrap__result-holly").evaluate("(e)=>e.naturalWidth>100")
    holly=page.locator(".unwrap__result-holly")
    assert holly.evaluate("(e)=>getComputedStyle(e).maskImage.includes('reveal-holly-alpha.webp') || getComputedStyle(e).webkitMaskImage.includes('reveal-holly-alpha.webp')")
    assert page.evaluate("""async () => {
      const image=new Image(); image.src='/img/reveal-holly-alpha.webp'; await image.decode();
      const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
      const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
      const a=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      return image.width===220 && image.height===59 && a[3]===0 && a[a.length-1]===0 &&
        a.some((v,i)=>i%4===3 && v===255);
    }"""), "Holly mask must have transparent corners and opaque artwork"
    assert page.locator(".unwrap__result").evaluate("(e)=>e.getBoundingClientRect().top>=innerWidth*.40"), "Reference card must sit lower on the landscape"
    assert page.locator(".unwrap__result-sprig").evaluate("(e)=>e.naturalWidth>100")
    assert page.locator(".unwrap__result").evaluate("(e)=>Math.abs(e.getBoundingClientRect().width/innerWidth-.873)<.02")
    expect(page.get_by_role("link",name="Message Jordan")).to_have_attribute("href","/p/"+TOKEN+"/chat")
    expect(page.get_by_role("link",name="View Jordan's Wishlist")).to_be_visible()
    assert len(reads)==1
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path=str(OUT/"webkit-04-result.png"))
    print("WEBKIT_REVIEW_RESULT:"+base64.b64encode(page.screenshot(type="jpeg",quality=65,scale="css")).decode())
    context.close()
    browser.close()
print("WebKit mobile: intact gift, partial tear and final stationery verified")

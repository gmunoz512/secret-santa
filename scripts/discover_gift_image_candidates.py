"""Find review candidates on explicitly selected manufacturer product pages.
Never modifies the catalog or retains photos. Candidate variant/model and image
rights must be reviewed before a URL can be approved for release.
"""
import json
import urllib.request
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

PAGES = {
    "B0CKYYDHLS": "https://www.bagsmart.com/products/crush-toiletry-bag?variant=40608259801170",
    "B0C4GYJ4XK": "https://bedsurehome.com/products/solid-flannel-heated-blanket",
}
def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Accept": "text/html,application/json"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return r.read(6*1024*1024).decode("utf-8", "replace")
class Meta(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values = {}
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and a.get("property") in ("og:title", "og:image", "og:image:secure_url"):
            self.values[a["property"]] = a.get("content", "")
for asin,page in PAGES.items():
    print("IMAGE CANDIDATE SOURCE", asin, page, flush=True)
    try:
        meta = Meta()
        meta.feed(fetch(page))
        print("METADATA", json.dumps(meta.values), flush=True)
    except Exception as e:
        print("METADATA UNAVAILABLE", str(e), flush=True)
    try:
        endpoint = page.split("?")[0] + ".js"
        product = json.loads(fetch(endpoint))
        variants = [{"title":v.get("title"),"sku":v.get("sku"),"image":v.get("featured_image")} for v in product.get("variants",[]) if (asin == "B0CKYYDHLS" and "black" in v.get("title","").lower()) or (asin == "B0C4GYJ4XK" and any(color in v.get("title","").lower() for color in ("cream", "ivory")) and "queen" in v.get("title","").lower())]
        print("VARIANT CANDIDATES", json.dumps({"title":product.get("title"),"featured_image":product.get("featured_image"),"variants":variants}, ensure_ascii=False), flush=True)
    except Exception as e:
        print("VARIANT DATA UNAVAILABLE", str(e), flush=True)

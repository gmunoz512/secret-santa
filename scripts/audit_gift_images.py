"""Check the actual external image endpoints used by the gift guide.
No images are retained. A successful decode and non-placeholder dimensions do not
prove the image depicts the correct product; manual inspection is still needed.
"""
import concurrent.futures
import io
import json
import re
import urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
catalog = (ROOT / "src/lib/gifts/catalog.ts").read_text()
extra = (ROOT / "src/lib/gifts/verifiedRecommendations.ts").read_text()
raw = extra[extra.index("= [")+2:extra.rindex("];")+1]
raw = "\n".join(line for line in raw.splitlines() if not line.lstrip().startswith("//"))
products = json.loads(raw)
band = (ROOT / "src/lib/gifts/bandExpansion.ts").read_text()
products += json.loads(band[band.index("= [")+2:band.rindex("];")+1])
for line in catalog.splitlines():
    asin = re.search(r'\basin: "([A-Z0-9]{10})"', line)
    if not asin:
        continue
    name = re.search(r'\bname: "([^"]+)"', line)
    brand = re.search(r'\bbrandImage: "([^"]+)"', line)
    p = {"asin": asin.group(1), "name": name.group(1) if name else asin.group(1)}
    if brand:
        p["brandImage"] = brand.group(1)
    products.append(p)

def check(p):
    asin = p["asin"]
    urls = [p["brandImage"]] if p.get("brandImage") else [
        f"https://m.media-amazon.com/images/P/{asin}.01._SCLZZZZZZZ_SX500_.jpg",
        f"https://ws-na.amazon-adsystem.com/widgets/q?_encoding=UTF8&ASIN={asin}&Format=_SL250_&ID=AsinImage&MarketPlace=US&ServiceVersion=20070822&WS=1&tag=emeraldglass-20",
    ]
    reasons = []
    for i, url in enumerate(urls):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Accept": "image/*"})
            with urllib.request.urlopen(req, timeout=12) as r:
                data = r.read(8*1024*1024)
            with Image.open(io.BytesIO(data)) as img:
                w,h = img.size
                img.verify()
            if min(w,h) < 50:
                raise ValueError(f"placeholder-sized image {w}x{h}")
            return {"asin":asin,"name":p["name"],"ok":True,"source":i,"width":w,"height":h}
        except Exception as e:
            reasons.append(str(e))
    return {"asin":asin,"name":p["name"],"ok":False,"errors":reasons}

assert len({p["asin"] for p in products}) == len(products), "Duplicate ASIN"
assert len(products) >= 200, f"Incomplete audit input: {len(products)}"
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
    results = list(pool.map(check, products))
for r in results:
    print(json.dumps(r, ensure_ascii=False), flush=True)
passed = sum(r["ok"] for r in results)
print(f"IMAGE AUDIT: {passed}/{len(results)} decoded; {len(results)-passed} failed", flush=True)
Path("gift-image-audit.json").write_text(json.dumps(results, ensure_ascii=False, indent=2))
raise SystemExit(0 if passed == len(results) else 1)

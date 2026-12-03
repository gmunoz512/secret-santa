"""Verify crawler-visible metadata and JPEG delivery without accessing real invitations."""
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
import json

class Meta(HTMLParser):
    def __init__(self):
        super().__init__()
        self.props = {}
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta":
            self.props[a.get("property", a.get("name"))] = a.get("content")

base = "http://127.0.0.1:4173"
for path in ["/", "/join/preview-test"]:
    with urllib.request.urlopen(base + path) as r:
        h = Meta()
        h.feed(r.read().decode())
    assert h.props["og:image"] == "https://santaclo.app/share-preview.jpg", path
    assert h.props["og:image:type"] == "image/jpeg"
    assert h.props["og:image:width"] == "1199"
    assert h.props["og:image:height"] == "630"
    assert h.props["twitter:image"] == h.props["og:image"]
    assert "Santacló" in h.props["og:title"]
with urllib.request.urlopen(base + "/share-preview.jpg") as r:
    assert r.headers.get_content_type() == "image/jpeg", r.headers
    data = r.read()
    assert data.startswith(b"\xff\xd8\xff") and len(data) > 10000
    assert data == Path("public/share-preview.jpg").read_bytes()
v = json.loads(Path("vercel.json").read_text())
assert any("share-preview.jpg" in x["source"] and x["destination"] == "/index.html" for x in v["rewrites"])
assert any(x["source"] == "/join/:path*" and any(h["key"] == "Cache-Control" and "no-store" in h["value"] for h in x["headers"]) for x in v["headers"])
print("Share preview HTML, original JPEG bytes, rewrite exclusion and invitation privacy passed.")

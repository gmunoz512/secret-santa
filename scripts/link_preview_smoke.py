"""Exercise the deployed preview function with synthetic payloads only."""
import json
import urllib.request
import urllib.error

ENDPOINT = "https://gqpglwvsmyevtdnsvtwi.supabase.co/functions/v1/link-preview"

def post(body):
    req = urllib.request.Request(ENDPOINT, data=body, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=18) as res:
            return res.status, json.loads(res.read(8192))
    except urllib.error.HTTPError as res:
        return res.code, json.loads(res.read(8192))

assert post(b'{"url":"https://localhost/"}') == (200, {"image": None}), "Local URL rejection"
assert post(b'{"url":"https://localhost/","padding":"' + b'x'*5000 + b'"}') == (200, {"image": None}), "Oversized request rejection"
assert post(b'not json')[0] == 400, "Malformed request rejection"
# These are synthetic, structurally prohibited URLs, not network probes.
for url in ["https://shop.internal.", "https://shop.example.com:8443/", "https://user:password@shop.example.com/"]:
    assert post(json.dumps({"url": url}).encode()) == (200, {"image": None}), "Destination policy rejection"
status, data = post(b'{"url":"https://santaclo.app/"}')
assert status == 200 and data.get("image") == "https://santaclo.app/share-preview.jpg", "Public image extraction"
print("Production preview: public image extraction, oversized body, invalid URL, destination policy and malformed JSON passed.")

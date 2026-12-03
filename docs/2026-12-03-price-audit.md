# December 3, 2026 — partial catalog price refresh (US)

Scope: individual Amazon ASINs, not search suggestions. Existing prices are static catalog estimates, not a live price feed. Amazon direct listing price access was unavailable during this review; the following changes are based on dated third-party Amazon price observations. They do not prove the current checkout price. No expired coupons, list-price strike-throughs, or unrelated variants were used as observed current prices.

| ASIN | Product | Prior | Observed | Observation date | Source |
|---|---|---:|---:|---|---|
| B00HFQQ0VU | Waterpik Aquarius WP-660 | 49.99 | 99.99 | Dec 3 | https://trackpin.co/cyber-monday/water-flossers |
| B0FJ3VXF3Q | Skullcandy Hesh 360 | 49.99 | 69.99 | Dec 1 | https://www.basketprice.com/p/skullcandy-hesh-360-wireless-over-ear-bluetooth-headphones-b0fj3vxf3q |
| B0FXN2JWST | Echo Dot graphite (newest model) | 49.99 | 99.99 | Dec 2 | https://app.parseshelf.com/best-sellers/electronics/667846011-home-audio-and-theater/ |

Five products moved from $25–50 to $50–100; three additional existing estimates were refreshed within their existing tiers. Seven new candidates replace the five slots with a two-product buffer. Expected static catalog counts: 50 / 52 / 55 / 50, plus one gift card without a fixed price. Six replacement candidates were rejected after their image checks failed. The final seven candidates remain subject to browser and image checks. Newly added photos must pass real image tests; a successful URL download alone is not a browser-rendering check.

## Additional December 3 observations

| ASIN | Prior | Observed | Source |
|---|---:|---:|---|
| B09B8V1LZ3 | 50 | 79.99 | https://app.parseshelf.com/best-sellers/electronics/667846011-home-audio-and-theater/ |
| B0BP9SNVH9 | 45 | 84.99 | https://parseshelf.com/best-sellers/electronics/ |
| B0CFPJYX7P | 160 | 199.99 | https://parseshelf.com/best-sellers/electronics/ |
| B00EB4ADQW | 16 | 18.17 | https://parseshelf.com/best-sellers/electronics/ |
| B0CCY6VG8Z | 33.99 | 41.99 | https://app.parseshelf.com/best-sellers/brand/dreo/ (Dec 2) |
| B0BQZBMXD4 | New | 33.83 | https://app.parseshelf.com/best-sellers/electronics/667846011-home-audio-and-theater/ |
| B0BQPNMXQV | New | 29.95 | https://parseshelf.com/best-sellers/electronics/ |
| B0DJGDC3BD | New | 39.99 | https://app.parseshelf.com/best-sellers/electronics/weekly/ |
| B0C1QNRGHC | New | 39.95 | https://parseshelf.com/best-sellers/electronics/ |

| B09DT48V16 | New | 35.99 | https://parseshelf.com/best-sellers/electronics/ |
| B0FNWCYLZN | New | 36.99 | https://parseshelf.com/best-sellers/electronics/ |
| B0GHYJ7BS9 | New | 39.95 | https://parseshelf.com/best-sellers/electronics/ |

JBL Clip 5 and Soundcore 2 also matched their existing $49.95 and $29.99 estimates in the December 3 electronics snapshot.

## Outstanding verification
The remainder of the catalog has not been reverified as of Dec 3. Count compliance is not price compliance. Do not describe this partial update as a complete audit. A full refresh requires a source of current US Amazon offer data for every ASIN (prefer Amazon Creators API with server-side credentials), using the selected listing/variant, new-condition available offer, and unconditional price rather than coupons or list prices. Record observation timestamp and source; separate unavailable/unknown prices rather than making up values. Recalculate each tier from unrounded prices, replace shortfalls with distinct verified products, and run the actual browser image audit before declaring the complete catalog verified.

Image check run 160 failed three newly proposed ASINs (1×1 placeholder) and the existing Lancôme mascara duo (manufacturer image HTTP 403). All three failed new ASINs have been removed; the Lancôme issue remains open. Production Chromium run 157 rendered 201/201 in its desktop and mobile contexts, but this does not disprove the customer's two observed missing photos.

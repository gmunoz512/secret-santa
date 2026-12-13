import { describe, expect, it } from "vitest";
import { amazonAsinFromUrl, amazonCdnImage, findImage, isPublicIp, isSafeUrl, publicDnsAnswers } from "../supabase/functions/_shared/preview";

describe("link preview destination policy", () => {
  it("accepts normal public store domains and normalizes fully qualified names", () => {
    expect(isSafeUrl("https://www.amazon.com/dp/example")?.hostname).toBe("www.amazon.com");
    expect(isSafeUrl("https://shop.example.com.:443/p")?.hostname).toBe("shop.example.com");
    expect(isSafeUrl("http://shop.example.com:80/p")).not.toBeNull();
  });

  it("rejects IP literals, local DNS names and non-default ports", () => {
    for (const url of [
      "https://127.0.0.1", "https://8.8.8.8", "https://[::1]",
      "https://[2606:4700::1111]", "https://localhost.",
      "https://shop.internal.", "https://router.home.arpa",
      "https://shop.example.com:8443", "https://shop.example.com:80",
      "https://user:password@shop.example.com", "file:///tmp/test",
    ]) expect(isSafeUrl(url), url).toBeNull();
  });

  it("accepts normal public IPv4 and IPv6 DNS answers", () => {
    for (const address of ["8.8.8.8", "93.184.216.34", "2606:4700::1111", "2001:4860:4860::8888"]) {
      expect(isPublicIp(address), address).toBe(true);
    }
  });

  it("rejects special-purpose and malformed DNS answers", () => {
    for (const address of [
      "0.0.0.0", "10.0.0.1", "100.64.0.1", "127.0.0.1", "169.254.1.1",
      "172.16.0.1", "192.168.0.1", "192.0.0.1", "192.0.2.1",
      "192.88.99.1", "198.18.0.1", "198.51.100.1", "203.0.113.1",
      "224.0.0.1", "255.255.255.255", "999.1.1.1", "::", "::1",
      "::ffff:7f00:1", "fc00::1", "fe80::1", "ff02::1",
      "2001:db8::1", "2002::1", "3fff::1", "64:ff9b::1", "not-an-address",
    ]) expect(isPublicIp(address), address).toBe(false);
  });

  it("rejects empty or mixed public/private DNS answer sets", () => {
    expect(publicDnsAnswers([])).toBe(false);
    expect(publicDnsAnswers(["8.8.8.8", "10.0.0.1"])).toBe(false);
    expect(publicDnsAnswers(["8.8.8.8", "2606:4700::1111"])).toBe(true);
  });

  it("extracts the ASIN from Amazon product URLs, including a.co redirect targets", () => {
    expect(amazonAsinFromUrl("https://www.amazon.com/dp/B0DQ6BFCNG?ref=cm_sw_r_cso_cp_apin_dp_x")).toBe("B0DQ6BFCNG");
    expect(amazonAsinFromUrl("https://www.amazon.com/Some-Bag/dp/b0dq6bfcng/ref=sr_1_1")).toBe("B0DQ6BFCNG");
    expect(amazonAsinFromUrl("https://www.amazon.com/gp/product/B07FZ8S74R")).toBe("B07FZ8S74R");
    expect(amazonAsinFromUrl("https://a.co/d/0dUU4iOF")).toBeNull();
    expect(amazonAsinFromUrl("https://www.amazon.com/s?k=bag")).toBeNull();
    expect(amazonAsinFromUrl("https://evil.example.com/dp/B0DQ6BFCNG")).toBeNull();
    expect(amazonCdnImage("B0DQ6BFCNG")).toBe("https://m.media-amazon.com/images/P/B0DQ6BFCNG.01._SCLZZZZZZZ_SX500_.jpg");
    expect(amazonCdnImage("nope")).toBeNull();
  });

  it("rejects unsafe image metadata while keeping normal HTTPS images", () => {
    const page = "https://shop.example.com/products/1";
    expect(findImage('<meta property="og:image" content="/image.jpg">', page)).toBe("https://shop.example.com/image.jpg");
    expect(findImage('<meta property="og:image" content="https://127.0.0.1/image.jpg">', page)).toBeNull();
    expect(findImage('<meta property="og:image" content="https://shop.internal/image.jpg">', page)).toBeNull();
    expect(findImage('<meta property="og:image" content="https://user:password@shop.example.com/image.jpg">', page)).toBeNull();
    expect(findImage('<meta property="og:image" content="https://shop.internal/image.jpg"><meta name="twitter:image" content="https://cdn.example.com/ok.jpg">', page)).toBe("https://cdn.example.com/ok.jpg");
  });
});

import { describe, expect, it } from "vitest";
import { countdownLabel, daysUntil, hostOf, safeHref } from "../src/lib/format.ts";

describe("format helpers", () => {
  it("counts days in local time", () => {
    const today = new Date(2026, 11, 1, 23, 30);
    expect(daysUntil("2026-12-02", today)).toBe(1);
    expect(daysUntil("2026-12-01", today)).toBe(0);
    expect(daysUntil(null, today)).toBeNull();
    expect(countdownLabel(5)).toBe("5 days to go");
    expect(countdownLabel(-2)).toBe("Already happened");
  });

  it("only links to http(s) urls", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("https://example.com/x")).toBe("https://example.com/x");
    expect(hostOf("https://www.etsy.com/listing/1")).toBe("etsy.com");
  });
});

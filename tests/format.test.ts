import { describe, expect, it } from "vitest";
import { countdownLabel, dateTimeLabel, formatMonthDay, daysUntil, hostOf, safeHref } from "../src/lib/format.ts";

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

describe("dateTimeLabel", () => {
  it("formats a timestamp with and without the weekday", () => {
    const iso = new Date(2026, 10, 30, 15, 8).toISOString();
    const plain = dateTimeLabel(iso);
    expect(plain).toMatch(/Nov 30/);
    expect(plain).toMatch(/3:08/);
    expect(dateTimeLabel(iso, { weekday: true })).toMatch(/Mon/);
  });
});

describe("formatMonthDay", () => {
  it("shows a local month and day without the weekday", () => {
    expect(formatMonthDay("2026-12-15")).toMatch(/Dec\w* 15|15 Dec/);
    expect(formatMonthDay(null)).toBeNull();
    expect(formatMonthDay("nope")).toBeNull();
  });
});

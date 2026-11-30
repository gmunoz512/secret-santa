import { describe, expect, it } from "vitest";
import { COUNTRIES, E164, formatContact, maskContact, normalizeContact, normalizeEmail, normalizePhone } from "../supabase/functions/_shared/contact";

const ok = (r: ReturnType<typeof normalizePhone>) => (r.ok ? r.value : `ERR: ${r.error}`);

describe("email", () => {
  it("accepts and lower-cases real addresses", () => {
    expect(normalizeEmail("  Ana.Paula+gifts@Example.COM ")).toEqual({ ok: true, value: "ana.paula+gifts@example.com" });
    expect(normalizeEmail("a@b.co").ok).toBe(true);
  });
  it("rejects typos and blanks", () => {
    for (const bad of ["", "ana", "ana@", "ana@example", "ana @example.com", "ana@@example.com", "ana@example..com", `${"a".repeat(195)}@x.com`]) {
      expect(normalizeEmail(bad).ok, bad).toBe(false);
    }
  });
});

describe("phone (E.164)", () => {
  it("defaults to the US", () => {
    expect(ok(normalizePhone("(555) 201-4477"))).toBe("+15552014477");
    expect(ok(normalizePhone("555.201.4477"))).toBe("+15552014477");
    expect(ok(normalizePhone("1 555 201 4477"))).toBe("+15552014477");
  });
  it("rejects bad US numbers", () => {
    for (const bad of ["555-1234", "055 201 4477", "555 101 4477", "555201447712", "call me", ""]) {
      expect(normalizePhone(bad).ok, bad).toBe(false);
    }
  });
  it("uses the country picker", () => {
    expect(ok(normalizePhone("07700 900123", "GB"))).toBe("+447700900123");
    expect(ok(normalizePhone("612 345 678", "ES"))).toBe("+34612345678");
    expect(ok(normalizePhone("55 1234 5678", "MX"))).toBe("+525512345678");
    expect(ok(normalizePhone("0412 345 678", "AU"))).toBe("+61412345678");
    expect(ok(normalizePhone("312 345 6789", "IT"))).toBe("+393123456789");
    expect(ok(normalizePhone("(416) 555-0199", "CA"))).toBe("+14165550199");
  });
  it("lets a typed + override the picker", () => {
    expect(ok(normalizePhone("+44 7700 900123", "US"))).toBe("+447700900123");
    expect(ok(normalizePhone("0044 7700 900123", "US"))).toBe("+447700900123");
    expect(normalizePhone("+0 123", "US").ok).toBe(false);
  });
  it("always produces valid E.164", () => {
    for (const c of COUNTRIES) {
      const r = normalizePhone(c.dial === "1" ? "212 555 0147" : "612 345 678", c.code);
      if (r.ok) expect(r.value, c.code).toMatch(E164);
    }
  });
});

describe("helpers", () => {
  it("dispatches by kind", () => {
    expect(normalizeContact("email", "X@Y.io")).toEqual({ ok: true, value: "x@y.io" });
    expect(normalizeContact("sms", "2125550147")).toEqual({ ok: true, value: "+12125550147" });
  });
  it("formats and masks without leaking the whole contact", () => {
    expect(formatContact({ kind: "sms", value: "+15552014477" })).toBe("(555) 201-4477");
    expect(formatContact({ kind: "sms", value: "+447700900123" })).toBe("+447700900123");
    expect(maskContact({ kind: "sms", value: "+15552014477" })).toBe("•••• 4477");
    expect(maskContact({ kind: "email", value: "german@example.com" })).toBe("g•••@example.com");
  });
});

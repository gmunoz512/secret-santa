import { describe, expect, it } from "vitest";
import { defaultDate, defaultExchangeName } from "../src/lib/catalog";
import { canOpen, finishPlan, initialState, NOTE_MAX, reducer, STEPS, validate } from "../src/lib/wizard";

const today = new Date(2026, 10, 30, 10, 0); // Nov 30, 2026 10:00 local

describe("wizard defaults", () => {
  it("starts on Christmas with a ready-made name, date and budget", () => {
    const s = initialState(today, "German");
    expect(s.name).toBe("Christmas Gift Exchange 2026");
    expect(s.date).toBe("2026-12-25");
    expect(s.budget).toBe("$50");
    expect(s.drawMode).toBe("now");
    expect(STEPS).toHaveLength(7);
  });

  it("knows the next date for each occasion", () => {
    expect(defaultDate("halloween", today)).toBe("2027-10-31");
    expect(defaultDate("thanksgiving", today)).toBe("2027-11-25");
    expect(defaultDate("thanksgiving", new Date(2026, 0, 5))).toBe("2026-11-26");
    expect(defaultDate("newyear", today)).toBe("2026-12-31");
    expect(defaultDate("other", today)).toBe("");
    expect(defaultExchangeName("other", 2026)).toBe("Gift Exchange 2026");
  });
});

describe("wizard reducer", () => {
  it("renames the exchange with the occasion until the name is edited", () => {
    let s = initialState(today, "German");
    s = reducer(s, { type: "occasion", occasion: "hanukkah", today });
    expect(s.name).toBe("Hanukkah Gift Exchange 2026");
    s = reducer(s, { type: "set", patch: { name: "Office swap" } });
    s = reducer(s, { type: "occasion", occasion: "newyear", today });
    expect(s.name).toBe("Office swap");
    expect(s.date).toBe("2026-12-31");
  });

  it("caps the note at the counter's limit", () => {
    const s = reducer(initialState(today), { type: "set", patch: { note: "x".repeat(400) } });
    expect(s.note).toHaveLength(NOTE_MAX);
  });

  it("only opens later steps once the exchange exists", () => {
    let s = initialState(today, "German");
    expect(canOpen("details", s)).toBe(true);
    expect(canOpen("restrictions", s)).toBe(false);
    s = reducer(s, { type: "created", token: "t".repeat(24), inviteCode: "abcd2345" });
    expect(canOpen("theme", s)).toBe(true);
  });
});

describe("wizard validation", () => {
  it("needs a name and an organizer", () => {
    const s = initialState(today);
    expect(validate("details", s, today)).toMatch(/your name/);
    expect(validate("details", { ...s, organizerName: "G", name: " " }, today)).toMatch(/name/);
    expect(validate("details", { ...s, organizerName: "G" }, today)).toMatch(/email/);
    const ok = { ...s, organizerName: "G", contact: { kind: "email" as const, text: "g@example.com", country: "US" } };
    expect(validate("details", ok, today)).toBe("");
  });

  it("asks the organizer how to send their own link, and checks it", () => {
    const s = { ...initialState(today, "G"), contact: { kind: "sms" as const, text: "555-12", country: "US" } };
    expect(validate("details", s, today)).toMatch(/10-digit/);
    expect(validate("details", { ...s, contact: { ...s.contact, text: "(555) 201-4477" } }, today)).toBe("");
    // once the exchange exists the contact is managed from the exchange page
    expect(validate("details", { ...s, token: "t" }, today)).toBe("");
  });

  it("rejects an exchange date in the past", () => {
    const s = { ...initialState(today, "G"), date: "2026-11-01" };
    expect(validate("details", s, today)).toMatch(/hasn't passed/);
  });

  it("requires a future draw time before the exchange date when scheduling", () => {
    const base = { ...initialState(today, "G"), drawMode: "schedule" as const };
    expect(validate("draw", base, today)).toMatch(/Pick a date/);
    expect(validate("draw", { ...base, drawAt: "2026-11-30T10:02" }, today)).toMatch(/5 minutes/);
    expect(validate("draw", { ...base, drawAt: "2026-12-28T10:00" }, today)).toMatch(/before the exchange/);
    expect(validate("draw", { ...base, drawAt: "2026-12-20T18:00" }, today)).toBe("");
    expect(validate("draw", { ...base, drawMode: "now" }, today)).toBe("");
  });

  it("never draws before invites go out; schedules only when asked", () => {
    const s = initialState(today, "G");
    expect(finishPlan(s)).toBe("manual");
    expect(finishPlan({ ...s, drawMode: "schedule" })).toBe("schedule");
  });
});

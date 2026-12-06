import { describe, expect, it } from "vitest";
import { defaultDate, defaultExchangeName } from "../src/lib/catalog";
import { canOpen, finishPlan, groupInitialState, GROUP_STEPS, initialState, NOTE_MAX, reducer, STEPS, validate, validateCreation } from "../src/lib/wizard";
import type { SavedGroupDetail, SavedGroupMember } from "../src/lib/savedGroups";

const today = new Date(2026, 10, 30, 10, 0); // Nov 30, 2026 10:00 local

const member = (id: string, name: string, takes = true, source: string | null = `p-${id}`, org = false): SavedGroupMember =>
  ({ id, name, contact_kind: null, contact: null, source_participant_id: source, takes_part: takes, is_organizer: org });

function groupDetail(over: Partial<SavedGroupDetail> = {}): SavedGroupDetail {
  return {
    id: "g1", token: "gtok", name: "Family Christmas 2025", budget: "$50", theme: "snow", occasion: "christmas",
    avoid_previous: true, last_exchange_id: "e1", last_exchange_name: "Family Christmas 2025",
    last_exchange_status: "drawn", last_exchange_date: "2025-12-25", last_exchange_token: "tok1",
    last_started_at: "2025-11-01T00:00:00Z", created_at: "2025-11-01T00:00:00Z",
    members: [
      member("m1", "Organizer", true, "p-m1", true),
      member("m2", "A"), member("m3", "B"), member("m4", "C"), member("m5", "D"),
    ],
    exclusions: [{ a_member_id: "m2", b_member_id: "m3" }],
    blocked_pair_count: 5,
    ...over,
  };
}

function loadedGroup(over: Partial<SavedGroupDetail> = {}) {
  return reducer(groupInitialState("gtok", today), { type: "groupLoaded", group: groupDetail(over), today });
}

describe("wizard defaults", () => {
  it("starts on Christmas with a ready-made name, date and budget", () => {
    const s = initialState(today, "German");
    expect(s.name).toBe("Christmas Gift Exchange 2026");
    expect(s.date).toBe("2026-12-25");
    expect(s.budget).toBe("$50");
    expect(s.drawMode).toBe("now");
    expect(STEPS).toEqual(["details", "draw", "note", "theme"]);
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
  it("starts fresh with Christmas defaults", () => {
    const s = reducer(initialState(today), { type: "set", patch: { name: "Old draft" } });
    expect(reducer(s, { type: "reset", state: initialState(today) }).name).toBe("Christmas Gift Exchange 2026");
  });

  it("caps the note at the counter's limit", () => {
    const s = reducer(initialState(today), { type: "set", patch: { note: "x".repeat(400) } });
    expect(s.note).toHaveLength(NOTE_MAX);
  });

  it("opens later steps after validation without creating an exchange", () => {
    const s = initialState(today, "German");
    expect(canOpen("details", s, today)).toBe(true);
    expect(canOpen("draw", s, today)).toBe(false);
    const valid = {...s, contact: { kind: "email" as const, text: "g@example.com", country: "US" }};
    expect(canOpen("theme", valid, today)).toBe(true);
    expect(valid.token).toBeNull();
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

describe("wizard group start", () => {
  it("keeps the normal steps and adds a roster step first for groups", () => {
    expect(STEPS).toEqual(["details", "draw", "note", "theme"]);
    expect(GROUP_STEPS).toEqual(["roster", "details", "draw", "note", "theme"]);
    const s = groupInitialState("gtok", today);
    expect(s.groupToken).toBe("gtok");
    expect(s.group).toBeNull();
    expect(s.groupReady).toBe(false);
  });

  it("applies the group defaults once, then refreshes only the roster", () => {
    const loaded = loadedGroup();
    expect(loaded.name).toBe("Family Christmas 2026");
    expect(loaded.date).toBe("2026-12-25");
    expect(loaded.budget).toBe("$50");
    expect(loaded.theme).toBe("snow");
    expect(loaded.organizerName).toBe("Organizer");
    expect(loaded.groupReady).toBe(true);
    const edited = { ...loaded, name: "Our Christmas 2026" };
    const refreshed = reducer(edited, { type: "groupLoaded", group: groupDetail(), today });
    expect(refreshed.name).toBe("Our Christmas 2026");
    expect(refreshed.group?.name).toBe("Family Christmas 2025");
  });

  it("opens the roster step only with a group source, and blocks starting below three", () => {
    const pending = groupInitialState("gtok", today);
    expect(validate("roster", pending, today)).toMatch(/Loading your group/);
    expect(validate("roster", initialState(today), today)).toMatch(/Choose a saved group/);
    expect(canOpen("details", pending, today)).toBe(false);
    const loaded = loadedGroup();
    expect(validate("roster", loaded, today)).toBe("");
    expect(canOpen("details", loaded, today)).toBe(true);
    const few = loadedGroup({ members: [member("m1", "Organizer", true, "p-m1", true), member("m2", "A")] });
    expect(validate("roster", few, today)).toMatch(/three people/);
    expect(validateCreation(few, today)).toMatch(/three people/);
    expect(canOpen("details", few, today)).toBe(false);
  });

  it("does not ask a group start for a contact, and needs a date", () => {
    const loaded = loadedGroup();
    expect(validate("details", loaded, today)).toBe("");
    expect(validate("details", { ...loaded, date: "" }, today)).toMatch(/Pick an exchange date/);
    expect(canOpen("draw", loaded, today)).toBe(true);
  });
});

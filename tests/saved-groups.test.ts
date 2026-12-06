import { describe, expect, it } from "vitest";
import {
  carriedOver, copiedExclusions, defaultSaveGroupName, droppedExclusions, groupStartDefaults, importedCount,
  needsAvoidPreviousOn, nextGroupYear, rollGroupName, saveGroupCarryover, startBlockers, takesPartCount,
  type SavedGroupDetail, type SavedGroupMember,
} from "../src/lib/savedGroups";

const today = new Date(2026, 10, 30, 10, 0); // Nov 30, 2026 10:00 local

const member = (id: string, name: string, takes = true, source: string | null = `p-${id}`, org = false): SavedGroupMember =>
  ({ id, name, contact_kind: null, contact: null, source_participant_id: source, takes_part: takes, is_organizer: org });

function detail(over: Partial<SavedGroupDetail> = {}): SavedGroupDetail {
  return {
    id: "g1", token: "gtok", name: "Family Christmas 2025", budget: "$50", theme: "snow", occasion: "christmas",
    avoid_previous: true, last_exchange_id: "e1", last_exchange_name: "Family Christmas 2025",
    last_exchange_status: "drawn", last_exchange_date: "2025-12-25", last_exchange_token: "tok1",
    last_started_at: "2025-11-01T00:00:00Z", created_at: "2025-11-01T00:00:00Z",
    members: [
      member("m1", "Organizer", true, "p-m1", true),
      member("m2", "A"), member("m3", "B"), member("m4", "C"), member("m5", "D"),
    ],
    exclusions: [{ a_member_id: "m2", b_member_id: "m3" }, { a_member_id: "m3", b_member_id: "m4" }],
    blocked_pair_count: 5,
    ...over,
  };
}

describe("group name roll", () => {
  it("rolls the year in the group name and appends one when there is none", () => {
    expect(rollGroupName("Family Christmas 2025", 2026)).toBe("Family Christmas 2026");
    expect(rollGroupName("Christmas 2025 Party 2025", 2026)).toBe("Christmas 2026 Party 2026");
    expect(rollGroupName("Family Christmas", 2026)).toBe("Family Christmas 2026");
    expect(rollGroupName("x".repeat(79), 2026)).toHaveLength(80);
  });

  it("takes the year from the next occurrence of the occasion", () => {
    expect(nextGroupYear({ occasion: "christmas" }, today)).toBe(2026);
    expect(nextGroupYear({ occasion: "christmas" }, new Date(2026, 11, 26))).toBe(2027);
    expect(nextGroupYear({ occasion: "other" }, today)).toBe(2026);
  });

  it("builds the wizard defaults from the group", () => {
    const d = groupStartDefaults(detail(), today);
    expect(d).toEqual({
      occasion: "christmas",
      name: "Family Christmas 2026",
      date: "2026-12-25",
      budget: "$50",
      theme: "snow",
      organizerName: "Organizer",
    });
    expect(groupStartDefaults(detail({ budget: null }), today).budget).toBe("");
  });
});

describe("roster rules", () => {
  it("counts who is in, including an organizer sitting out", () => {
    const d = detail();
    expect(takesPartCount(d)).toBe(5);
    expect(importedCount(d)).toBe(5);
    const sitting = detail({ members: [member("m1", "Organizer", false, "p-m1", true), member("m2", "A"), member("m3", "B")] });
    expect(takesPartCount(sitting)).toBe(2);
    expect(importedCount(sitting)).toBe(3);
  });

  it("drops exclusions whose endpoint is sitting out, and says why", () => {
    const d = detail({ members: [
      member("m1", "Organizer", true, "p-m1", true),
      member("m2", "A"), member("m3", "B"), member("m4", "C", false), member("m5", "D"),
    ] });
    expect(copiedExclusions(d)).toEqual([{ a_member_id: "m2", b_member_id: "m3" }]);
    expect(droppedExclusions(d)).toEqual([{ a: "B", b: "C", reason: "C is sitting this one out" }]);
    expect(droppedExclusions(detail())).toEqual([]);
  });

  it("marks fresh members as having no prior pairing", () => {
    const d = detail({ members: [...detail().members, member("m6", "Eve", true, null)] });
    expect(d.members.filter((m) => !m.source_participant_id).map((m) => m.name)).toEqual(["Eve"]);
  });
});

describe("start blockers", () => {
  it("lets a drawn group with a past date and three or more people start", () => {
    expect(startBlockers(detail(), today)).toEqual([]);
  });

  it("refuses a second open exchange and points at the wait", () => {
    const d = detail({ last_exchange_status: "open", last_exchange_date: "2026-12-25" });
    expect(startBlockers(d, today)[0]).toMatchObject({ kind: "open" });
    expect(startBlockers(d, today)[0].message).toMatch(/already has an open exchange/);
  });

  it("refuses starting before last year's exchange date has passed", () => {
    const d = detail({ last_exchange_date: "2026-12-25" });
    expect(startBlockers(d, today)[0]).toMatchObject({ kind: "wait" });
    expect(startBlockers(d, today)[0].message).toMatch(/after that date/);
  });

  it("refuses an undrawn source exchange", () => {
    const d = detail({ last_exchange_status: "open", last_started_at: null, last_exchange_date: null });
    expect(startBlockers(d, today)[0]).toMatchObject({ kind: "wait" });
    expect(startBlockers(d, today)[0].message).toMatch(/drawn/);
  });

  it("blocks starting with fewer than three people taking part, and says why", () => {
    const d = detail({ members: [member("m1", "Organizer", true, "p-m1", true), member("m2", "A")] });
    expect(startBlockers(d, today)).toEqual([{
      kind: "few",
      message: "Keep at least three people taking part, including the organizer. A draw needs three or more.",
    }]);
  });
});

describe("carried over", () => {
  it("counts what the Ready page shows after a start", () => {
    expect(carriedOver(detail())).toEqual({ membersImported: 5, exclusionsCopied: 2, blockedPairs: 5, avoidPrevious: true });
    const off = detail({ avoid_previous: false });
    expect(carriedOver(off).blockedPairs).toBe(0);
    expect(carriedOver(off).avoidPrevious).toBe(false);
  });
});

describe("save as a group", () => {
  it("starts the group name from the exchange name, trimmed to 80 characters", () => {
    expect(defaultSaveGroupName("Family Christmas 2025")).toBe("Family Christmas 2025");
    expect(defaultSaveGroupName("  Family Christmas  ")).toBe("Family Christmas");
    expect(defaultSaveGroupName("x".repeat(90))).toHaveLength(80);
    expect(defaultSaveGroupName("   ")).toBe("");
  });

  it("copies the whole roster, sitting-out members included, and every restriction", () => {
    const participants = [{ takes_part: true }, { takes_part: true }, { takes_part: false }];
    expect(saveGroupCarryover(participants, [{ id: "x1", a_id: "a", b_id: "b" }])).toEqual({
      memberCount: 3, takesPartCount: 2, sittingOutCount: 1, exclusionCount: 1,
    });
    expect(saveGroupCarryover(participants, null)).toEqual({
      memberCount: 3, takesPartCount: 2, sittingOutCount: 1, exclusionCount: 0,
    });
    expect(saveGroupCarryover([], [])).toEqual({
      memberCount: 0, takesPartCount: 0, sittingOutCount: 0, exclusionCount: 0,
    });
  });

  it("always ends with last year's pairings blocked", () => {
    // The exchange's repeat rule is off when it never set repeat avoidance,
    // and unknown when it cannot be read: the save turns it on in both cases.
    expect(needsAvoidPreviousOn(false)).toBe(true);
    expect(needsAvoidPreviousOn(null)).toBe(true);
    expect(needsAvoidPreviousOn(true)).toBe(false);
  });
});

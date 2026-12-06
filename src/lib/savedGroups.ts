// Saved groups: the types and pure rules for the group client.
// Kept free of React and API calls so the rules are tested directly
// (tests/saved-groups.test.ts). The hook lives in src/lib/groups.tsx.
import { defaultDate, occasionLabel, themeImage } from "./catalog";
import { formatShortDate } from "./format";
import type { Occasion, Theme } from "./types";

/** Session keys for the group-start flow (tab-scoped, like the wizard draft). */
export const GROUP_START_KEY = "santaclaude:group-start";
/** Carried-over summary the wizard leaves for the Ready page, read once. */
export const GROUP_STARTED_KEY = "santaclaude:group-started";

/** One row of my_saved_groups, plus the token that opened the last exchange. */
export type SavedGroup = {
  id: string;
  token: string;
  name: string;
  budget: string | null;
  theme: Theme;
  occasion: Occasion;
  avoid_previous: boolean;
  last_exchange_id: string | null;
  last_exchange_name: string | null;
  last_exchange_status: "open" | "drawn" | null;
  last_exchange_date: string | null;
  /** Organizer token of the last exchange, for linking at an open exchange. */
  last_exchange_token: string | null;
  member_count: number;
  takes_part_count: number;
  exclusion_count: number;
  last_started_at: string | null;
  created_at: string;
};

export type SavedGroupMember = {
  id: string;
  name: string;
  contact_kind: "email" | "sms" | null;
  contact: string | null;
  /** Null for people added fresh: no prior pairing, no exclusions. */
  source_participant_id: string | null;
  takes_part: boolean;
  is_organizer: boolean;
};

export type SavedGroupExclusion = { a_member_id: string; b_member_id: string };

/** get_saved_group: the list fields plus the editable roster. */
export type SavedGroupDetail = Omit<SavedGroup, "member_count" | "takes_part_count" | "exclusion_count"> & {
  members: SavedGroupMember[];
  exclusions: SavedGroupExclusion[];
  /** Last year's pairings that would stay blocked for people still in. */
  blocked_pair_count: number;
};

/** What the Ready page shows after a group start. Written by the wizard, read once. */
export type GroupStartedSummary = {
  token: string;
  groupName: string;
  membersImported: number;
  exclusionsCopied: number;
  blockedPairs: number;
  avoidPrevious: boolean;
};

/** The year the next exchange runs in: the next occurrence of the occasion. */
export function nextGroupYear(group: Pick<SavedGroup, "occasion">, today: Date): number {
  const date = defaultDate(group.occasion, today);
  return date ? Number(date.slice(0, 4)) : today.getFullYear();
}

/** The exchange name for the next run: the group name with its year rolled forward. */
export function rollGroupName(name: string, year: number): string {
  const rolled = name.replace(/\b20\d{2}\b/g, String(year));
  const next = rolled === name ? `${name} ${year}` : rolled;
  return next.slice(0, 80);
}

/** Open exchanges first, then the most recently run groups, then the newest groups. */
export function prioritizeSavedGroups(groups: SavedGroup[]): SavedGroup[] {
  return [...groups].sort((a, b) => {
    const open = Number(b.last_exchange_status === "open") - Number(a.last_exchange_status === "open");
    if (open) return open;
    const date = (b.last_exchange_date ?? "").localeCompare(a.last_exchange_date ?? "");
    if (date) return date;
    return b.created_at.localeCompare(a.created_at);
  });
}

/** The organizer is always created, even sitting the draw out. */
export function takesPartCount(detail: Pick<SavedGroupDetail, "members">): number {
  return detail.members.filter((m) => m.takes_part).length;
}

export function organizerMember(detail: Pick<SavedGroupDetail, "members">): SavedGroupMember | undefined {
  return detail.members.find((m) => m.is_organizer);
}

/** People created in the next exchange: the organizer plus everyone taking part. */
export function importedCount(detail: Pick<SavedGroupDetail, "members">): number {
  return detail.members.filter((m) => m.takes_part || m.is_organizer).length;
}

/** Exclusions that survive the start: both endpoints are in the next exchange. */
export function copiedExclusions(detail: Pick<SavedGroupDetail, "members" | "exclusions">): SavedGroupExclusion[] {
  const kept = new Set(detail.members.filter((m) => m.takes_part || m.is_organizer).map((m) => m.id));
  return detail.exclusions.filter((x) => kept.has(x.a_member_id) && kept.has(x.b_member_id));
}

export type DroppedExclusion = { a: string; b: string; reason: string };

/** Exclusions the start drops, with the names and why, for the review step. */
export function droppedExclusions(detail: Pick<SavedGroupDetail, "members" | "exclusions">): DroppedExclusion[] {
  const byId = new Map(detail.members.map((m) => [m.id, m]));
  const out: DroppedExclusion[] = [];
  for (const x of detail.exclusions) {
    const a = byId.get(x.a_member_id);
    const b = byId.get(x.b_member_id);
    if (!a || !b) continue;
    const sidelined = [a, b].filter((m) => !m.takes_part && !m.is_organizer);
    if (sidelined.length) {
      out.push({ a: a.name, b: b.name, reason: `${sidelined.map((m) => m.name).join(" and ")} ${sidelined.length > 1 ? "are" : "is"} sitting this one out` });
    }
  }
  return out;
}

export function memberExclusions(detail: Pick<SavedGroupDetail, "members" | "exclusions">, memberId: string): SavedGroupMember[] {
  const byId = new Map(detail.members.map((m) => [m.id, m]));
  const out: SavedGroupMember[] = [];
  for (const x of detail.exclusions) {
    const other = x.a_member_id === memberId ? byId.get(x.b_member_id) : x.b_member_id === memberId ? byId.get(x.a_member_id) : undefined;
    if (other) out.push(other);
  }
  return out;
}

/** The names in one exclusion, for display. */
export function exclusionNames(detail: Pick<SavedGroupDetail, "members">, x: SavedGroupExclusion): [string, string] {
  const byId = new Map(detail.members.map((m) => [m.id, m.name]));
  return [byId.get(x.a_member_id) ?? "Someone", byId.get(x.b_member_id) ?? "Someone"];
}

export type StartBlocker = { kind: "open" | "wait" | "few"; message: string };

/** Why this group cannot start yet, in the order the UI shows them. */
export function startBlockers(detail: SavedGroupDetail, today: Date): StartBlocker[] {
  const out: StartBlocker[] = [];
  const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  if (detail.last_exchange_status === "open" && detail.last_started_at) {
    out.push({ kind: "open", message: "This group already has an open exchange. Start again once it is finished." });
  } else if (detail.last_exchange_status !== "drawn") {
    out.push({ kind: "wait", message: "Start a new exchange once the last exchange is drawn and its date has passed." });
  } else if (detail.last_exchange_date && detail.last_exchange_date >= day) {
    out.push({ kind: "wait", message: `Last year's exchange is on ${formatShortDate(detail.last_exchange_date) ?? detail.last_exchange_date}. You can start the next one after that date.` });
  }
  if (takesPartCount(detail) < 3) {
    out.push({ kind: "few", message: "Keep at least three people taking part, including the organizer. A draw needs three or more." });
  }
  return out;
}

/** Wizard defaults for a group start: name rolled, date from the occasion, rules carried over. */
export function groupStartDefaults(group: SavedGroupDetail, today: Date): {
  occasion: Occasion; name: string; date: string; budget: string; theme: Theme; organizerName: string;
} {
  const year = nextGroupYear(group, today);
  return {
    occasion: group.occasion,
    name: rollGroupName(group.name, year),
    date: defaultDate(group.occasion, today),
    budget: group.budget ?? "",
    theme: group.theme,
    organizerName: organizerMember(group)?.name ?? "",
  };
}

/** The carried-over numbers the Ready page shows after a group start. */
export function carriedOver(detail: SavedGroupDetail): Omit<GroupStartedSummary, "token" | "groupName"> {
  return {
    membersImported: importedCount(detail),
    exclusionsCopied: copiedExclusions(detail).length,
    blockedPairs: detail.avoid_previous ? detail.blocked_pair_count : 0,
    avoidPrevious: detail.avoid_previous,
  };
}

/** What "Save as a group" copies from a drawn exchange: the whole roster, sitting-out members included, and every restriction. */
export type SaveGroupCarryover = { memberCount: number; takesPartCount: number; sittingOutCount: number; exclusionCount: number };
export function saveGroupCarryover(
  participants: readonly { takes_part: boolean }[],
  exclusions: readonly unknown[] | null,
): SaveGroupCarryover {
  const takesPartCount = participants.filter((p) => p.takes_part).length;
  return {
    memberCount: participants.length,
    takesPartCount,
    sittingOutCount: participants.length - takesPartCount,
    exclusionCount: exclusions?.length ?? 0,
  };
}

/** The name the save form starts with: the exchange name, trimmed to the 80-character group limit. */
export function defaultSaveGroupName(exchangeName: string): string {
  return exchangeName.trim().slice(0, 80);
}

/**
 * create_saved_group copies the exchange's avoid_previous rule, which is off
 * when the exchange never set repeat avoidance. The save turns it on after
 * creation unless it is already on, so a saved group always blocks last
 * year's pairings.
 */
export function needsAvoidPreviousOn(avoidPrevious: boolean | null): boolean {
  return avoidPrevious !== true;
}

export const groupThemeImage = (group: Pick<SavedGroup, "theme">) => themeImage(group.theme, "sm");
export const groupOccasionLabel = (group: Pick<SavedGroup, "occasion">) => occasionLabel(group.occasion);

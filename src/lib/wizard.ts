import { checkContact, emptyContact, type ContactDraft } from "./contact";
// The create-exchange wizard's state and rules, kept pure so they're tested
// (tests/wizard.test.ts). The page component only renders and calls the API.
import { defaultDate, defaultExchangeName } from "./catalog";
import { groupStartDefaults, startBlockers, type SavedGroupDetail } from "./savedGroups";
import type { MyView, Occasion, Theme } from "./types";

export const STEPS = ["details", "draw", "note", "theme"] as const;
export type Step = (typeof STEPS)[number];

/** A group start runs the same steps with a roster review first. */
export const GROUP_STEPS = ["roster", "details", "draw", "note", "theme"] as const;
export type GroupStep = (typeof GROUP_STEPS)[number];

export const NOTE_MAX = 250;

export type WizardState = {
  occasion: Occasion;
  name: string;
  /** True once the person edits the name, so changing the occasion stops renaming it. */
  nameTouched: boolean;
  date: string;
  budget: string;
  organizerName: string;
  /** How the organizer gets their own private link (asked before the exchange is created). */
  contact: ContactDraft;
  drawMode: "now" | "schedule";
  /** Local date-time string from <input type="datetime-local">, e.g. 2026-12-20T18:00 */
  drawAt: string;
  note: string;
  theme: Theme;
  /** Set after final creation succeeds; retained if scheduling needs a retry. */
  token: string | null;
  inviteCode: string | null;
  /** A group start: the group's bearer token and its roster, loaded once. */
  groupToken: string | null;
  group: SavedGroupDetail | null;
  /** True once the group defaults (rolled name, date, budget, theme) are applied. */
  groupReady: boolean;
};

export function initialState(today: Date, organizerName = ""): WizardState {
  return {
    occasion: "christmas",
    name: defaultExchangeName("christmas", Number(defaultDate("christmas", today).slice(0, 4))),
    nameTouched: false,
    date: defaultDate("christmas", today),
    budget: "$50",
    organizerName,
    contact: emptyContact(),
    drawMode: "now",
    drawAt: "",
    note: "",
    theme: "giftbox",
    token: null,
    inviteCode: null,
    groupToken: null,
    group: null,
    groupReady: false,
  };
}

/** A fresh wizard for starting a group's next exchange. */
export function groupInitialState(groupToken: string, today: Date): WizardState {
  return { ...initialState(today), groupToken };
}

export type Action =
  | { type: "reset"; state: WizardState }
  | { type: "set"; patch: Partial<WizardState> }
  | { type: "created"; token: string; inviteCode: string }
  /** The group roster arrived. Defaults apply once; later loads only refresh the roster. */
  | { type: "groupLoaded"; group: SavedGroupDetail; today: Date };

export function reducer(s: WizardState, a: Action): WizardState {
  switch (a.type) {
    case "reset": return a.state;
    case "set": {
      const next = { ...s, ...a.patch };
      if ("name" in a.patch) next.nameTouched = true;
      if (next.note.length > NOTE_MAX) next.note = next.note.slice(0, NOTE_MAX);
      return next;
    }
    case "created":
      return { ...s, token: a.token, inviteCode: a.inviteCode };
    case "groupLoaded": {
      if (s.groupReady) return { ...s, group: a.group };
      const d = groupStartDefaults(a.group, a.today);
      return {
        ...s, group: a.group, groupReady: true,
        occasion: d.occasion, name: d.name, nameTouched: true,
        date: d.date, budget: d.budget, theme: d.theme, organizerName: d.organizerName,
      };
    }
  }
}

/** Returns a message for the first thing blocking this step, or "" when it's fine to go on. */
export function validate(step: Step | GroupStep, s: WizardState, now: Date): string {
  if (step === "roster") {
    if (!s.groupToken) return "Choose a saved group to start from.";
    if (!s.group) return "Loading your group…";
    return startBlockers(s.group, now)[0]?.message ?? "";
  }
  if (step === "details") {
    if (!s.name.trim()) return "Give your exchange a name.";
    if (s.name.trim().length > 80) return "Keep the name under 80 characters.";
    if (!s.organizerName.trim()) return "Add your name so people know who's organizing.";
    if (s.organizerName.trim().length > 60) return "Keep your name under 60 characters.";
    if (s.groupToken && !s.date) return "Pick an exchange date.";
    if (s.date && s.date < isoDay(now)) return "Pick an exchange date that hasn't passed yet.";
    if (!s.token && !s.groupToken) {
      const c = checkContact(s.contact ?? emptyContact(), true);
      if (!c.ok) return c.error;
    }
  }
  if (step === "draw" && s.drawMode === "schedule") {
    if (!s.drawAt) return "Pick a date and time for the draw.";
    const at = new Date(s.drawAt);
    if (Number.isNaN(at.getTime())) return "That date and time don't look right.";
    if (at.getTime() < now.getTime() + 5 * 60_000) return "Pick a draw time at least 5 minutes from now.";
    if (s.date && isoDay(at) > s.date) return "Schedule the draw before the exchange date.";
  }
  if (step === "note" && s.note.length > NOTE_MAX) return `Keep the note under ${NOTE_MAX} characters.`;
  return "";
}

export function stepIndex(step: string | undefined, list: readonly string[] = STEPS): number {
  const i = list.indexOf(step as Step);
  return i < 0 ? 0 : i;
}

/** Later steps require a valid roster (group starts), details, and draw plan, not an existing exchange. */
export function canOpen(step: Step | GroupStep, s: WizardState, now = new Date()): boolean {
  const list = (s.groupToken ? GROUP_STEPS : STEPS) as readonly string[];
  const index = list.indexOf(step);
  if (index < 0) return false;
  if (index > 0 && s.groupToken && validate("roster", s, now)) return false;
  const detailsAt = list.indexOf("details");
  const drawAt = list.indexOf("draw");
  return (index <= detailsAt || !validate("details", s, now)) && (index <= drawAt || !validate("draw", s, now));
}
export function validateCreation(s: WizardState, now: Date): string {
  return (s.groupToken ? validate("roster", s, now) : "") || validate("details", s, now) || validate("draw", s, now) || validate("note", s, now);
}

/**
 * What happens to the draw when "Create Exchange" is pressed. Invites go out
 * after creation, so nothing is drawn yet: "now" means the organizer taps
 * Draw Names (instant matches) once everyone's in; "schedule" sets the time.
 */
export function finishPlan(s: WizardState): "manual" | "schedule" {
  return s.drawMode === "schedule" ? "schedule" : "manual";
}

function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Copy settings only: never copy contacts, participants, restrictions or old tokens. */
export function reuseExchangeDraft(view: MyView, today: Date): WizardState {
  const s = initialState(today, view.me.name);
  const old = view.exchange;
  return { ...s, name: old.name.replace(/\b20\d{2}\b/g, s.date.slice(0,4)).slice(0,80), nameTouched: true, budget: old.budget ?? "", note: (old.message ?? "").slice(0,NOTE_MAX), theme: old.theme ?? "giftbox" };
}

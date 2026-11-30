import { checkContact, emptyContact, type ContactDraft } from "./contact";
// The create-exchange wizard's state and rules, kept pure so they're tested
// (tests/wizard.test.ts). The page component only renders and calls the API.
import { defaultDate, defaultExchangeName } from "./catalog";
import type { Occasion, Theme } from "./types";

export const STEPS = ["occasion", "details", "draw", "restrictions", "note", "invite", "theme"] as const;
export type Step = (typeof STEPS)[number];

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
  /** Set once the exchange exists (created when leaving the details step). */
  token: string | null;
  inviteCode: string | null;
};

export function initialState(today: Date, organizerName = ""): WizardState {
  return {
    occasion: "christmas",
    name: defaultExchangeName("christmas", today.getFullYear()),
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
  };
}

export type Action =
  | { type: "occasion"; occasion: Occasion; today: Date }
  | { type: "set"; patch: Partial<WizardState> }
  | { type: "created"; token: string; inviteCode: string };

export function reducer(s: WizardState, a: Action): WizardState {
  switch (a.type) {
    case "occasion": {
      if (s.occasion === a.occasion) return s;
      const year = Number((defaultDate(a.occasion, a.today) || s.date || String(a.today.getFullYear())).slice(0, 4));
      return {
        ...s,
        occasion: a.occasion,
        name: s.nameTouched ? s.name : defaultExchangeName(a.occasion, year || a.today.getFullYear()),
        date: s.token ? s.date : defaultDate(a.occasion, a.today) || s.date,
      };
    }
    case "set": {
      const next = { ...s, ...a.patch };
      if ("name" in a.patch) next.nameTouched = true;
      if (next.note.length > NOTE_MAX) next.note = next.note.slice(0, NOTE_MAX);
      return next;
    }
    case "created":
      return { ...s, token: a.token, inviteCode: a.inviteCode };
  }
}

/** Returns a message for the first thing blocking this step, or "" when it's fine to go on. */
export function validate(step: Step, s: WizardState, now: Date): string {
  if (step === "details") {
    if (!s.name.trim()) return "Give your exchange a name.";
    if (s.name.trim().length > 80) return "Keep the name under 80 characters.";
    if (!s.organizerName.trim()) return "Add your name so people know who's organizing.";
    if (s.date && s.date < isoDay(now)) return "Pick an exchange date that hasn't passed yet.";
    if (!s.token) {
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

export function stepIndex(step: string | undefined): number {
  const i = STEPS.indexOf(step as Step);
  return i < 0 ? 0 : i;
}

/** The furthest step someone may open: everything after details needs the exchange to exist. */
export function canOpen(step: Step, s: WizardState): boolean {
  return stepIndex(step) <= 1 || s.token !== null;
}

/**
 * What happens to the draw when "Create Exchange" is pressed. Invites go out
 * after creation, so nothing is drawn yet: "now" means the organizer taps
 * Draw Names (instant matches) once everyone's in; "schedule" sets the time.
 */
export function finishPlan(s: WizardState): "manual" | "schedule" {
  return s.drawMode === "schedule" ? "schedule" : "manual";
}

export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

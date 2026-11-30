// One source of truth for contact validation: the edge functions use the same file.
import { normalizeContact, type Contact, type ContactKind } from "../../supabase/functions/_shared/contact";

export * from "../../supabase/functions/_shared/contact";

export type ContactDraft = { kind: ContactKind; text: string; country: string };

export const emptyContact = (kind: ContactKind = "email"): ContactDraft => ({ kind, text: "", country: "US" });

/** Turn what was typed into a saved contact. Blank is fine unless `required`. */
export function checkContact(
  d: ContactDraft,
  required: boolean,
): { ok: true; contact: Contact | null } | { ok: false; error: string } {
  if (!d.text.trim()) {
    return required
      ? { ok: false, error: d.kind === "email" ? "Add your email so we can send you your private link." : "Add your mobile number so we can text you your private link." }
      : { ok: true, contact: null };
  }
  const r = normalizeContact(d.kind, d.text, d.country);
  return r.ok ? { ok: true, contact: { kind: d.kind, value: r.value } } : { ok: false, error: r.error };
}

/** Draft from a saved contact (e.g. "+15552014477" shows as-is with the US picked). */
export function draftFrom(kind: ContactKind | null | undefined, value: string | null | undefined): ContactDraft {
  if (!kind || !value) return emptyContact();
  if (kind === "sms" && value.startsWith("+1")) return { kind, text: value.slice(2), country: "US" };
  return { kind, text: value, country: "US" };
}


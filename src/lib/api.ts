import { SUPABASE_KEY, SUPABASE_URL } from "../config";
import { accountRpc, signedInAccountId, signedInEmail } from "../auth/session";
import type { Contact } from "./contact";
import type { AddedGift } from "./gifts/added";
import type { SavedGroup, SavedGroupDetail } from "./savedGroups";
import type { Claim, Interests, Invite, MyView, Occasion, Theme, WishItem } from "./types";

export class ApiError extends Error {
  constructor(message: string, readonly code?: string) { super(message); }
}
export type ViewSnapshot = { view: MyView | null; revision: string | null };

async function call<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  let res: Response;
  let text: string;
  const headers: Record<string, string> = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
  try {
    res = await fetch(`${SUPABASE_URL}${path}`, { method: "POST", headers, body: JSON.stringify(body), cache: "no-store", referrerPolicy: "no-referrer", signal });
    text = await res.text();
  } catch {
    throw new ApiError("Couldn't reach the server. Check your connection and try again.");
  }
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // A proxy's HTML error or truncated successful reply is not a missing exchange.
    throw new ApiError(res.ok ? "The server returned an incomplete response. Try again." : friendly(undefined));
  }
  if (!res.ok) {
    const err = data as { message?: string; error?: string; msg?: string; code?: string } | null;
    throw new ApiError(friendly(err?.message ?? err?.error ?? err?.msg), err?.code);
  }
  return data as T;
}

/** Bound reads only: never automatically retry a mutation that might have succeeded. */
async function readRpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    return await call<T>(`/rest/v1/rpc/${fn}`, args, controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

// Postgres check-constraint errors are not written for people; translate the common ones.
function friendly(message: unknown): string {
  if (typeof message !== "string" || !message) return "Something went wrong. Try again.";
  if (message.includes("violates check constraint")) {
    if (message.includes("email")) return "That email doesn't look right.";
    if (message.includes("url")) return "That link doesn't look right.";
    return "One of the fields is empty or too long.";
  }
  if (message.includes("participants_contact")) return "That email or phone number doesn't look right.";
  if (message.includes("invalid input syntax for type date")) return "That date doesn't look right.";
  if (message.includes("invalid input syntax for type timestamp")) return "That date and time don't look right.";
  return message;
}

const rpc = <T = void>(fn: string, args: Record<string, unknown>) =>
  call<T>(`/rest/v1/rpc/${fn}`, args);

const contactArgs = (c: Contact | null | undefined) => ({
  p_contact_kind: c?.value ? c.kind : null,
  p_contact: c?.value || null,
});

/** Ask the sender to deliver queued links now (a cron job also does it every minute). */
function kickNotify() {
  void call("/functions/v1/notify", {}).catch(() => undefined);
}
async function thenKick<T>(p: Promise<T>): Promise<T> {
  const r = await p;
  kickNotify();
  return r;
}

export type OrganizerDeliveryRow = { id: string; channel: "email" | "sms" | null; status: "no_contact" | "not_sent" | "queued" | "sending" | "sent" | "failed" | "dry_run" };
export type DeliveryResult = { queued: number; no_contact: number; throttled: number; pending?: number };

export type ExchangeFields = {
  name: string;
  budget: string;
  date: string;
  message: string;
  occasion: Occasion;
  theme: Theme;
};

export const api = {
  createExchange: async (
    a: ExchangeFields & { organizerName: string; organizerEmail?: string; takesPart: boolean; contact?: Contact | null },
  ) => {
    const owner = signedInAccountId();
    const args = {
      p_name: a.name,
      p_budget: a.budget,
      p_exchange_date: a.date || null,
      p_message: a.message,
      p_organizer_name: a.organizerName,
      p_organizer_email: a.organizerEmail || null,
      p_takes_part: a.takesPart,
      p_occasion: a.occasion,
      p_theme: a.theme,
      ...contactArgs(a.contact),
    };
    if (signedInEmail() && !owner) throw new ApiError("Sign in again before creating your exchange.");
    const result = await thenKick(owner ? accountRpc<{ token: string; invite_code: string }>(owner, "create_account_exchange", args) : rpc<{ token: string; invite_code: string }>("create_exchange", args));
    if (signedInAccountId() !== owner) throw new ApiError("Account changed. Sign in to the original account to recover your exchange.");
    return result;
  },
  /** Logs one open/join of a shared invite against the sharer's referral id. Best effort; never blocks the page. */
  recordInvite: (code: string, ref: string, kind: "open" | "join", visitor: string, token?: string): Promise<boolean> =>
    rpc<boolean>("record_invite_event", { p_code: code, p_ref: ref, p_kind: kind, p_visitor: visitor, p_token: token ?? null }).catch(() => false),
  /** Organizer only: who sent the invite, with open and join counts. */
  inviteStats: (token: string) => rpc<{ id: string; name: string; opens: number; joins: number }[]>("invite_stats", { p_token: token }),
  /** null when the invite code is unknown. */
  getInvite: (code: string) => rpc<Invite | null>("get_invite", { p_code: code }),
  join: (code: string, name: string, contact: Contact | null) =>
    thenKick(rpc<{ token: string }>("join_exchange", { p_code: code, p_name: name, ...contactArgs(contact) })),
  confirmInvitedName: (code: string, name: string, email: string) =>
    thenKick(rpc<{ confirmed: boolean }>("confirm_invited_name", { p_code: code, p_name: name, p_email: email })),
  /** null when the personal invite was already used or never existed. */
  getClaim: (code: string) => rpc<Claim | null>("get_claim", { p_code: code }),
  claim: (code: string, contact?: Contact | null) =>
    thenKick(rpc<{ token: string }>("claim_spot", { p_code: code, ...contactArgs(contact) })),
  /** null when the private link is unknown (or the person was removed). */
  view: (token: string) => readRpc<MyView | null>("get_my_view", { p_token: token }),
  /** Only a matching validator from this exact reader can reuse a private view. */
  viewSnapshot: async (token: string, previous?: ViewSnapshot): Promise<ViewSnapshot> => {
    let response: unknown;
    try {
      response = await readRpc<unknown>("get_my_view_snapshot", {
        p_token: token, p_revision: previous?.revision ?? null,
      });
    } catch (error) {
      // Rolling deploy compatibility, not a fallback for network/permission errors.
      if (error instanceof ApiError && error.code === "PGRST202") {
        return { view: await api.view(token), revision: null };
      }
      throw error;
    }
    const invalid = () => new ApiError("The server returned an incomplete response. Try again.");
    if (!response || typeof response !== "object") throw invalid();
    const value = response as { kind?: unknown; revision?: unknown; view?: unknown };
    if (value.kind === "missing") return { view: null, revision: null };
    if (typeof value.revision !== "string" || !/^[a-f0-9]{64}$/.test(value.revision)) throw invalid();
    if (value.kind === "unchanged") {
      if (!previous?.view || previous.revision !== value.revision) throw invalid();
      return previous;
    }
    if (value.kind === "full" && value.view && typeof value.view === "object") {
      const view = value.view as MyView;
      if (!view.exchange || !view.me || !Array.isArray(view.participants) || !Array.isArray(view.my_wishlist)) throw invalid();
      return { view, revision: value.revision };
    }
    throw invalid();
  },
  saveWish: (
    token: string,
    item: { id?: string; title: string; url: string; price: string; notes: string; image_url?: string | null },
  ) =>
    rpc<{ id: string }>("save_wish_item", {
      p_token: token,
      p_id: item.id ?? null,
      p_title: item.title,
      p_url: item.url,
      p_price: item.price,
      p_notes: item.notes,
      p_image_url: item.image_url ?? null,
    }),
  myShippingAddress: (token: string, drawnAt: string) => readRpc<{ address: string; expires_at: string } | null>("my_shipping_address", { p_token: token, p_drawn_at: drawnAt }),
  setMyShippingAddress: (token: string, drawnAt: string, address: string | null) => rpc<{ address: string; expires_at: string } | null>("set_my_shipping_address", { p_token: token, p_drawn_at: drawnAt, p_address: address }),
  recipientShippingAddress: (token: string, drawnAt: string) => readRpc<{ address: string; expires_at: string } | null>("my_recipient_shipping_address", { p_token: token, p_drawn_at: drawnAt }),
  myGiftPurchases: (token: string, drawnAt: string) => readRpc<string[]>("my_gift_purchase_marks", { p_token: token, p_drawn_at: drawnAt }),
  setMyGiftPurchase: (token: string, drawnAt: string, item: WishItem, purchased: boolean) => rpc<string[]>("set_my_gift_purchase", { p_token: token, p_drawn_at: drawnAt, p_wish_id: item.id, p_purchased: purchased, p_title: item.title, p_url: item.url, p_price: item.price, p_notes: item.notes }),
  deleteWish: (token: string, id: string) => rpc("delete_wish_item", { p_token: token, p_id: id }),
  /** A fellow participant's exchange wishlist. Server checks same-exchange membership. */
  participantWishlist: (token: string, participantId: string) =>
    readRpc<Interests & { id: string; name: string; photo?: string | null; wishlist: WishItem[] }>("get_participant_wishlist", { p_token: token, p_participant_id: participantId }),
  setMyInterests: (token: string, v: Interests) =>
    rpc<Interests>("set_my_interests", {
      p_token: token,
      p_interests: v.interests ?? [],
      p_into_lately: v.into_lately ?? null,
      p_please_avoid: v.please_avoid ?? null,
      p_shirt_size: v.shirt_size ?? null,
      p_shoe_size: v.shoe_size ?? null,
    }),
  /** Organizer only. No id nudges everyone with no wishlist and no interests. */
  organizerNudge: (token: string, participantId?: string) =>
    thenKick(rpc<{ queued: number }>("organizer_nudge", { p_token: token, p_participant_id: participantId ?? null })),
  send: (token: string, to: "giftee" | "santa", body: string) =>
    thenKick(rpc("send_message", { p_token: token, p_to: to, p_body: body })),
  updateExchange: (token: string, e: ExchangeFields) =>
    rpc("update_exchange", {
      p_token: token,
      p_name: e.name,
      p_budget: e.budget,
      p_exchange_date: e.date || null,
      p_message: e.message,
      p_occasion: e.occasion,
      p_theme: e.theme,
    }),
  repeatExchangeInfo: (token: string) => readRpc<{ imported: boolean; avoid_previous: boolean }>("repeat_exchange_info", { p_token: token }),
  /** Saved groups: the organizer's groups, one group in full, and the group that started an exchange (null when none). */
  createSavedGroup: (token: string, name: string) =>
    rpc<{ id: string; token: string }>("create_saved_group", { p_token: token, p_name: name }),
  mySavedGroups: (token: string) => readRpc<SavedGroup[]>("my_saved_groups", { p_token: token }),
  getSavedGroup: (groupToken: string) => readRpc<SavedGroupDetail>("get_saved_group", { p_group_token: groupToken }),
  exchangeGroup: (token: string) => readRpc<{ id: string; name: string; token: string } | null>("exchange_group", { p_token: token }),
  updateSavedGroup: (groupToken: string, patch: { name?: string | null; budget?: string | null; avoidPrevious?: boolean | null }) =>
    rpc<{ id: string; name: string; budget: string | null; avoid_previous: boolean }>("update_saved_group", {
      p_group_token: groupToken,
      p_name: patch.name ?? null,
      p_budget: patch.budget ?? null,
      p_avoid_previous: patch.avoidPrevious ?? null,
    }),
  /** Member id null adds a fresh member. Excluded ids null leaves exclusions alone, [] clears them. */
  setSavedGroupMember: (groupToken: string, member: { id?: string | null; name?: string | null; takesPart?: boolean | null; excludedMemberIds?: string[] | null }) =>
    rpc<string>("set_saved_group_member", {
      p_group_token: groupToken,
      p_member_id: member.id ?? null,
      p_name: member.name ?? null,
      p_contact_kind: null,
      p_contact: null,
      p_takes_part: member.takesPart ?? null,
      p_excluded_member_ids: member.excludedMemberIds ?? null,
    }),
  removeSavedGroupMember: (groupToken: string, memberId: string) =>
    rpc("remove_saved_group_member", { p_group_token: groupToken, p_member_id: memberId }),
  startGroupExchange: (groupToken: string, fields: { name: string; date: string; budget: string; drawAt: string | null; occasion: Occasion; theme: Theme; message: string }) =>
    rpc<{ token: string; invite_code: string; exchange_id: string; member_count: number }>("start_group_exchange", {
      p_group_token: groupToken,
      p_name: fields.name,
      p_exchange_date: fields.date,
      p_budget: fields.budget,
      p_draw_at: fields.drawAt,
      p_occasion: fields.occasion,
      p_theme: fields.theme,
      p_message: fields.message,
    }),
  repeatExchangePeople: (token: string, sourceToken: string, people: string[], avoid: boolean) => rpc<number>("repeat_exchange_people", { p_token: token, p_source_token: sourceToken, p_people: people, p_avoid: avoid }),
  setRepeatAvoidance: (token: string, enabled: boolean) => rpc("set_repeat_avoidance", { p_token: token, p_enabled: enabled }),
  /** drawAt: ISO timestamp, or null to go back to drawing by hand. */
  setDrawSchedule: (token: string, drawAt: string | null) =>
    rpc("set_draw_schedule", { p_token: token, p_draw_at: drawAt }),
  addPerson: (token: string, name: string, contact?: Contact | null) =>
    thenKick(
      rpc<{ id: string; claim_code: string }>("add_person", { p_token: token, p_name: name, ...contactArgs(contact) }),
    ),
  lateRoundStatus: (token: string) => readRpc<{ id: string; member_ids: string[] } | null>("late_round_status", { p_token: token }),
  addLatePeople: (token: string, names: string[]) => rpc<number>("add_late_people", { p_token: token, p_names: names }),
  removeLatePending: (token: string, round: string, person: string) => rpc("remove_late_pending", { p_token: token, p_round: round, p_person: person }),
  completeLateRound: (token: string, round: string) => thenKick(rpc<number>("complete_late_round", { p_token: token, p_round: round })),
  /** Yourself any time; the organizer only for people who haven't opened their invite yet. null clears it. */
  setContact: (token: string, id: string, contact: Contact | null) =>
    thenKick(
      rpc<{ contact_kind: Contact["kind"] | null; contact: string | null; queued: boolean }>("set_contact", {
        p_token: token,
        p_id: id,
        p_kind: contact?.value ? contact.kind : null,
        p_contact: contact?.value || null,
      }),
    ),
  reminderSettings: (token: string) => readRpc<{ rsvp: boolean; wishlist: boolean; opted_out: boolean; email_eligible: boolean }>("exchange_reminder_settings", { p_token: token }),
  setExchangeReminders: (token: string, rsvp: boolean, wishlist: boolean) => rpc("set_exchange_reminders", { p_token: token, p_rsvp: rsvp, p_wishlist: wishlist }),
  setMyReminderPreference: (token: string, optedOut: boolean) => rpc("set_my_reminder_preference", { p_token: token, p_opt_out: optedOut }),
  /** Organizer: re-send private links to one person, or everyone when id is omitted. */  organizerDeliverySummary: (token: string) => readRpc<OrganizerDeliveryRow[]>("organizer_delivery_summary", { p_token: token }),
  retryUnsentLinks: (token: string, channels: ("email" | "sms")[]) => thenKick(rpc<{ queued: number; skipped: number; throttled: number }>("retry_unsent_links", { p_token: token, p_channels: channels })),
  resendLinks: (token: string, id?: string) =>
    thenKick(rpc<DeliveryResult>("resend_links", { p_token: token, p_id: id ?? null })),
  /** Always answers the same way, whether or not the contact is on file. */
  requestLostLinks: (contact: Contact) =>
    thenKick(rpc<{ ok: true }>("request_lost_links", { p_kind: contact.kind, p_contact: contact.value })),
  /** Which channels have provider keys; false means dry run ("Sending not set up yet"). */
  notifyStatus: async (): Promise<{ email: boolean; sms: boolean } | null> => {
    try {
      return await call<{ email: boolean; sms: boolean }>("/functions/v1/notify", { status: true });
    } catch {
      return null;
    }
  },
  addExclusion: (token: string, a: string, b: string) => rpc("add_exclusion", { p_token: token, p_a: a, p_b: b }),
  removeExclusion: (token: string, id: string) => rpc("remove_exclusion", { p_token: token, p_id: id }),
  /** Members can rename themselves; only the organizer of this exchange can rename others. */
  renamePerson: (token: string, id: string, name: string) =>
    rpc<{ id: string; name: string }>("rename_person", { p_token: token, p_id: id, p_name: name }),
  setParticipantPhoto: (token: string, id: string, photo: string | null) =>
    rpc("set_participant_photo", { p_token: token, p_id: id, p_photo: photo }),
  setRevealPhoto: (token: string, id: string, photo: string | null) =>
    rpc("set_participant_reveal_photo", { p_token: token, p_id: id, p_photo: photo }),
  revealPhoto: (token: string, id: string | null = null) =>
    rpc<string | null>("get_participant_reveal_photo", { p_token: token, p_id: id }),
  removePerson: (token: string, id: string) => rpc("remove_participant", { p_token: token, p_participant: id }),
  setTakesPart: (token: string, takesPart: boolean) =>
    rpc("set_takes_part", { p_token: token, p_takes_part: takesPart }),
  resetDraw: (token: string, drawnAt: string, keepSchedule: boolean) => rpc("reset_draw_checked", { p_token: token, p_drawn_at: drawnAt, p_keep_schedule: keepSchedule }),
  draw: (token: string) => call<{ ok: true; count: number }>("/functions/v1/draw", { token }),
  /** Best-effort product photo for a wishlist link; null when none was found. */
  linkImage: async (url: string): Promise<string | null> => {
    try {
      const r = await call<{ image: string | null }>("/functions/v1/link-preview", { url });
      return r.image;
    } catch {
      return null;
    }
  },
};

/** Gifts German added from the admin page (public, read-only). Empty list if the server can't be reached. */
export function fetchAddedGifts(): Promise<AddedGift[]> {
  return readRpc<AddedGift[]>("guide_gifts", {});
}

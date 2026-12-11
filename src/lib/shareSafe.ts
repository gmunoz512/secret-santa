// The one place that is allowed to hand a link to the share sheet, the clipboard-for-invites,
// mailto: or sms:. A /p/<token> URL is somebody's private page (their match, their wishlist, their
// account on this device). Sharing one by mistake opens that person's page for whoever receives it,
// so every share/invite path goes through here and a private URL is refused outright.
// Pure (no DOM, no toast) so it runs in the Node tests; callers show the message.

const PRIVATE_PATH = /^\/(p|ready)(\/|$)/i;
const INVITE_PATH = /^\/(join|claim)\/[a-z0-9]{4,16}\/?$/i;

function pathOf(url: string): string | null {
  try { return new URL(url, "https://santaclo.app").pathname; } catch { return null; }
}

/** True for any private page: /p/<token>[/…] and /ready/<token>. */
export function isPrivateUrl(url: string): boolean {
  const path = pathOf(url);
  return path === null || PRIVATE_PATH.test(path);
}

/** The URL itself when it is a public invite (/join/<code>) or one-time personal invite (/claim/<code>), else null. */
export function inviteUrlOrNull(url: string | null | undefined): string | null {
  if (!url) return null;
  const path = pathOf(url);
  if (path === null || PRIVATE_PATH.test(path) || !INVITE_PATH.test(path)) return null;
  try { if (new URL(url, "https://santaclo.app").search.length > 0) return null; } catch { return null; }
  return url;
}

export const PRIVATE_LINK_REFUSED = "That link is private to one person, so it wasn't shared. Share the invite link instead.";

export type ShareResult = "shared" | "dismissed" | "unavailable" | "refused";
type ShareDeps = { share?: ((data: { title?: string; text?: string; url: string }) => Promise<void>) | undefined };

/** Opens the phone's share sheet with a public invite. Never with a private link. */
export async function shareInvite(data: { title?: string; text?: string; url: string }, deps?: ShareDeps): Promise<ShareResult> {
  if (!inviteUrlOrNull(data.url)) return "refused";
  const share = deps && "share" in deps ? deps.share : (typeof navigator !== "undefined" && typeof navigator.share === "function" ? navigator.share.bind(navigator) : undefined);
  if (!share) return "unavailable";
  try { await share(data); return "shared"; } catch { return "dismissed"; }
}

/** Copies a public invite. Never a private link. */
export async function copyInvite(url: string, deps?: { write?: (s: string) => Promise<void> }): Promise<"copied" | "refused" | "failed"> {
  if (!inviteUrlOrNull(url)) return "refused";
  const write = deps?.write ?? (typeof navigator !== "undefined" && navigator.clipboard ? (s: string) => navigator.clipboard.writeText(s) : undefined);
  if (!write) return "failed";
  try { await write(url); return "copied"; } catch { return "failed"; }
}

/** mailto:/sms: bodies only ever carry a public invite. */
export function mailtoInvite(url: string, subject: string, body: string): string | null {
  const safe = inviteUrlOrNull(url);
  return safe ? `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${body}\n\n${safe}\n\nSee you there!`)}` : null;
}
export function smsInvite(url: string, text: string): string | null {
  const safe = inviteUrlOrNull(url);
  return safe ? `sms:?&body=${encodeURIComponent(`${text} ${safe}`)}` : null;
}

/** Is this signed-in account the owner of the person a private link opens? (email or contact match) */
export function linkBelongsToAccount(accountEmail: string | null | undefined, me: { email?: string | null; contact?: string | null }): boolean {
  const a = (accountEmail ?? "").trim().toLowerCase();
  if (!a) return false;
  return [me.email, me.contact].some((v) => (v ?? "").trim().toLowerCase() === a);
}

/** Opening a private link on a device that is signed in as someone else, and has never remembered it, is a mix-up. */
export function isForeignPrivateLink(opts: { signedInEmail: string | null; knownOnDevice: boolean; overridden: boolean; me: { email?: string | null; contact?: string | null } }): boolean {
  if (!opts.signedInEmail || opts.knownOnDevice || opts.overridden) return false;
  return !linkBelongsToAccount(opts.signedInEmail, opts.me);
}

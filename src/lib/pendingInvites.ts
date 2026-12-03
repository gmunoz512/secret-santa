// General invite codes only; never private member or personal claim links.
import { THEMES } from "./catalog";
import type { Theme } from "./types";
export type PendingInvite = { code: string; name: string; confirmed?: boolean; theme?: Theme };
const isTheme = (value: unknown): value is Theme => THEMES.some(theme => theme.id === value);
const KEY = "santaclo:pending-invitations";
const valid = (code: unknown): code is string => typeof code === "string" && /^[a-z0-9]{4,16}$/i.test(code);
let memory: PendingInvite[] = [];
export function listPendingInvites(): PendingInvite[] {
  try {
    const rows: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(rows)) return [];
    return rows.filter(row => row && valid(row.code) && typeof row.name === "string").map(row => ({ code: row.code, name: row.name, ...(row.confirmed === true ? { confirmed: true } : {}), ...(isTheme(row.theme) ? { theme: row.theme } : {}) }));
  } catch { return memory.slice(); }
}
function write(rows: PendingInvite[]) {
  memory = rows;
  try { if (rows.length) sessionStorage.setItem(KEY, JSON.stringify(rows)); else sessionStorage.removeItem(KEY); } catch { /* in-memory fallback */ }
}
export function rememberPendingInvite(code: string, name: string, confirmed = false, theme?: Theme) {
  if (!valid(code) || !name.trim()) return;
  const rows = listPendingInvites();
  const previous = rows.find(row => row.code === code);
  const cover = isTheme(theme) ? theme : previous?.theme;
  write([{ code, name, ...(confirmed || previous?.confirmed ? { confirmed: true } : {}), ...(cover ? { theme: cover } : {}) }, ...rows.filter(row => row.code !== code)]);
}
/** Update an existing invitation from its public metadata. Never restore a dismissed card. */
export function refreshPendingInviteCover(code: string, name: string, theme?: Theme) {
  const rows = listPendingInvites();
  if (!rows.some(row => row.code === code)) return;
  write(rows.map(row => row.code === code ? { ...row, name: name.trim() ? name : row.name, ...(isTheme(theme) ? { theme } : {}) } : row));
}
export function forgetPendingInvite(code: string) { write(listPendingInvites().filter(row => row.code !== code)); }
export function clearPendingInvites() { write([]); }

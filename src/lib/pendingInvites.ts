// General invite codes only; never private member or personal claim links.
export type PendingInvite = { code: string; name: string; confirmed?: boolean };
const KEY = "santaclo:pending-invitations";
const valid = (code: unknown): code is string => typeof code === "string" && /^[a-z0-9]{4,16}$/i.test(code);
let memory: PendingInvite[] = [];
export function listPendingInvites(): PendingInvite[] {
  try {
    const rows: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(rows)) return [];
    return rows.filter(row => row && valid(row.code) && typeof row.name === "string").map(row => ({ code: row.code, name: row.name, ...(row.confirmed === true ? { confirmed: true } : {}) }));
  } catch { return memory.slice(); }
}
function write(rows: PendingInvite[]) {
  memory = rows;
  try { if (rows.length) sessionStorage.setItem(KEY, JSON.stringify(rows)); else sessionStorage.removeItem(KEY); } catch { /* in-memory fallback */ }
}
export function rememberPendingInvite(code: string, name: string, confirmed = false) {
  if (!valid(code) || !name.trim()) return;
  const rows = listPendingInvites();
  const wasConfirmed = rows.some(row => row.code === code && row.confirmed);
  write([{ code, name, ...(confirmed || wasConfirmed ? { confirmed: true } : {}) }, ...rows.filter(row => row.code !== code)]);
}
export function forgetPendingInvite(code: string) { write(listPendingInvites().filter(row => row.code !== code)); }
export function clearPendingInvites() { write([]); }

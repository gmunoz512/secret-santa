export type PendingInvite = { code: string; name: string };
const KEY = "santaclo:pending-invitations";
const valid = (code: unknown): code is string => typeof code === "string" && /^[a-z0-9]{4,16}$/i.test(code);
let memory: PendingInvite[] = [];
export function listPendingInvites(): PendingInvite[] {
  try {
    const rows: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(rows)) return [];
    return rows.filter(row => row && valid(row.code) && typeof row.name === "string").map(row => ({code: row.code, name: row.name}));
  } catch { return memory.slice(); }
}
function write(rows: PendingInvite[]) {
  memory = rows;
  try { if (rows.length) sessionStorage.setItem(KEY, JSON.stringify(rows)); else sessionStorage.removeItem(KEY); } catch { /* in-memory fallback */ }
}
export function rememberPendingInvite(code: string, name: string) {
  if (!valid(code) || !name.trim()) return;
  write([{code, name}, ...listPendingInvites().filter(row => row.code !== code)]);
}
export function forgetPendingInvite(code: string) { write(listPendingInvites().filter(row => row.code !== code)); }
export function clearPendingInvites() { write([]); }

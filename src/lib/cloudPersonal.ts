import { useEffect, useSyncExternalStore } from "react";
import { personalWishlistRpc, signedInAccountId, signedInEmail, subscribeToSession } from "../auth/session";
import { clearPersonal, deletePersonal, personalItems, savePersonal, usePersonalItems, wishSignature, type WishDraft } from "./personal";
import { safeHref } from "./format";
import type { WishItem } from "./types";

type Version = { revision: string | null; items: WishItem[] };
type State = Version & { owner: string | null; phase: "idle" | "loading" | "ready" | "error"; error: string };
const empty = (owner: string | null): State => ({ owner, revision: null, items: [], phase: "idle", error: "" });
let state = empty(null);
let generation = 0;
let pending: Promise<void> | null = null;
let writing = false;
let lastRead = 0;
const listeners = new Set<() => void>();
let off: (() => void) | null = null;
const emit = () => { for (const listener of listeners) listener(); };
function scope() {
  const owner = signedInAccountId();
  if (state.owner !== owner) {
    state = empty(owner);
    generation++;
    pending = null;
    writing = false;
    lastRead = 0;
  }
  return state;
}
function publish(next: State) { state = next; emit(); }
function current(owner: string, at: number) { return signedInAccountId() === owner && state.owner === owner && generation === at; }
function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!off) off = subscribeToSession(() => { scope(); emit(); });
  return () => { listeners.delete(fn); };
}
function decode(value: Version): Version {
  if (!value || !Array.isArray(value.items) || !(value.revision === null || typeof value.revision === "string")) throw new Error("Couldn't load your wishlist.");
  return value;
}
export function refreshPersonalCloud(force = false): Promise<void> {
  const s = scope(), owner = s.owner;
  if (!owner || writing) return Promise.resolve();
  if (pending) return pending;
  if (!force && s.phase === "ready" && Date.now() - lastRead < 10_000) return Promise.resolve();
  const at = generation;
  publish({ ...s, phase: "loading", error: "" });
  const work = (async () => {
    try {
      const version = decode(await personalWishlistRpc<Version>(owner, "my_personal_wishlist"));
      if (current(owner, at)) { lastRead = Date.now(); publish({ ...version, owner, phase: "ready", error: "" }); }
    } catch (e) {
      if (current(owner, at)) publish({ ...state, phase: "error", error: (e as Error).message });
    }
  })().finally(() => { if (pending === work) pending = null; });
  pending = work;
  return work;
}
async function change(transform: (items: WishItem[]) => WishItem[]) {
  const owner = signedInAccountId();
  if (!owner) throw new Error("Sign in again to sync your wishlist.");
  if (scope().phase !== "ready") await refreshPersonalCloud();
  const s = scope(), at = generation;
  if (s.owner !== owner || s.phase !== "ready") throw new Error("Couldn't sync your wishlist. Refresh and try again.");
  if (writing) throw new Error("Another wishlist change is saving. Try again.");
  writing = true;
  try {
    const items = transform(s.items);
    const result = decode(await personalWishlistRpc<Version>(owner, "save_personal_wishlist", { p_revision: s.revision, p_items: items }));
    if (!current(owner, at)) throw new Error("Your account changed.");
    publish({ ...result, owner, phase: "ready", error: "" });
    lastRead = Date.now();
  } catch (e) {
    if (current(owner, at)) { publish({ ...state, phase: "error", error: (e as Error).message }); }
    throw e;
  } finally {
    if (current(owner, at)) writing = false;
  }
}
function makeItem(draft: WishDraft): WishItem {
  const title = draft.title.trim(), url = draft.url.trim() ? safeHref(draft.url.trim()) : null;
  if (!title || title.length > 120) throw new Error("Enter an item name up to 120 characters.");
  if (draft.url.trim() && (!url || url.length > 500)) throw new Error("Enter a valid link up to 500 characters.");
  return { id: draft.id ?? crypto.randomUUID(), title, url, price: draft.price.trim().slice(0, 30) || null, notes: draft.notes.trim().slice(0, 300) || null, image_url: draft.image_url?.startsWith("https://") && draft.image_url.length <= 800 ? draft.image_url : null };
}
export async function saveMyPersonal(draft: WishDraft) {
  if (!signedInEmail()) { savePersonal(draft); return; }
  const item = makeItem(draft);
  await change(rows => {
    if (draft.id && !rows.some(w => w.id === draft.id)) throw new Error("This item no longer exists.");
    if (rows.some(w => w.id !== item.id && wishSignature(w) === wishSignature(item))) throw new Error("That item is already on your personal wishlist.");
    if (!draft.id && rows.length >= 100) throw new Error("Your personal list supports up to 100 items.");
    return draft.id ? rows.map(w => w.id === item.id ? item : w) : [...rows, item];
  });
}
export async function deleteMyPersonal(id: string) {
  if (!signedInEmail()) { deletePersonal(id); return; }
  await change(rows => rows.filter(w => w.id !== id));
}
export async function clearMyPersonal() {
  if (!signedInEmail()) { clearPersonal(); return; }
  const owner = signedInAccountId();
  await change(() => []);
  // Clear local legacy data only after a successful cloud mutation for the same account.
  if (signedInAccountId() === owner) clearPersonal();
}
export async function importLegacyPersonal() {
  const owner = signedInAccountId();
  if (!owner) throw new Error("Sign in to import your saved list.");
  const local = personalItems();
  await change(rows => {
    const seen = new Set(rows.map(wishSignature));
    const result = [...rows];
    for (const item of local) {
      const candidate = makeItem({ title: item.title, url: item.url ?? "", price: item.price ?? "", notes: item.notes ?? "", image_url: item.image_url });
      if (seen.has(wishSignature(candidate))) continue;
      seen.add(wishSignature(candidate));
      result.push(candidate);
    }
    if (result.length > 100) throw new Error("Remove some items before importing. Nothing was lost.");
    return result;
  });
  if (signedInAccountId() === owner) clearPersonal();
}
export function usePersonalList() {
  const local = usePersonalItems();
  const cloud = useSyncExternalStore(subscribe, scope);
  const account = !!signedInEmail();
  useEffect(() => { if (account && cloud.owner) void refreshPersonalCloud(); }, [account, cloud.owner]);
  return { account, items: account ? cloud.items : local, legacy: account ? local : [], phase: account ? (cloud.owner ? cloud.phase : "error") : "ready", error: account && !cloud.owner ? "Sign in again to sync your wishlist." : cloud.error };
}

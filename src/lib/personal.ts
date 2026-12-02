import { useSyncExternalStore } from "react";
import { isRememberedSession, signedInEmail, subscribeToSession } from "../auth/session";
import { safeHref } from "./format";
import type { WishItem } from "./types";

const PREFIX = "santaclo:personal:";
const EVENT = "santaclo:personal-change";
export type WishDraft = { id?: string; title: string; url: string; price: string; notes: string; image_url?: string | null };
function scope() {
  const email = signedInEmail()?.trim().toLowerCase();
  return email
    ? { store: isRememberedSession() ? localStorage : sessionStorage, key: PREFIX + "account:" + email }
    : { store: localStorage, key: PREFIX + "guest" };
}
function snapshot() {
  try { const { store, key } = scope(); return store.getItem(key) ?? "[]"; } catch { return "[]"; }
}
function parse(raw: string): WishItem[] {
  try { const rows = JSON.parse(raw); return Array.isArray(rows) ? rows : []; } catch { return []; }
}
export function personalItems() { return parse(snapshot()); }
function write(rows: WishItem[]) {
  const { store, key } = scope();
  store.setItem(key, JSON.stringify(rows));
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(fn: () => void) {
  const off = subscribeToSession(fn);
  window.addEventListener(EVENT, fn);
  return () => { off(); window.removeEventListener(EVENT, fn); };
}
export function usePersonalItems() { return parse(useSyncExternalStore(subscribe, snapshot)); }
export function wishSignature(item: { title: string; url?: string | null }) {
  const url = safeHref(item.url ?? null);
  return url ? "url:" + url : "title:" + item.title.trim().toLowerCase();
}
export function savePersonal(draft: WishDraft) {
  const title = draft.title.trim();
  if (!title || title.length > 120) throw new Error("Enter an item name up to 120 characters.");
  const url = draft.url.trim() ? safeHref(draft.url.trim()) : null;
  if (draft.url.trim() && !url) throw new Error("Enter a valid http or https link.");
  const rows = personalItems();
  const item: WishItem = { id: draft.id ?? crypto.randomUUID(), title, url, price: draft.price.trim().slice(0,30) || null, notes: draft.notes.trim().slice(0,300) || null, image_url: draft.image_url?.startsWith("https://") ? draft.image_url : null };
  if (rows.some((w) => w.id !== item.id && wishSignature(w) === wishSignature(item))) throw new Error("That item is already on your personal wishlist.");
  if (draft.id && !rows.some(w => w.id === draft.id)) throw new Error("This item no longer exists in your current list.");
  write(draft.id ? rows.map((w) => w.id === draft.id ? item : w) : [...rows, item]);
}
export function deletePersonal(id: string) { write(personalItems().filter((w) => w.id !== id)); }
export function clearPersonal() { write([]); }
export function clearTemporaryPersonal() {
  for (let i = sessionStorage.length - 1; i >= 0; i--) {
    const key = sessionStorage.key(i);
    if (key?.startsWith(PREFIX + "account:")) sessionStorage.removeItem(key);
  }
  window.dispatchEvent(new Event(EVENT));
}

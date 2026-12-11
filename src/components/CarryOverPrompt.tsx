import { useRef, useState } from "react";
import { api } from "../lib/api";
import { usePersonalList } from "../lib/cloudPersonal";
import { carryDismissKey, unsharedItems } from "../lib/wishTarget";
import type { MyView } from "../lib/types";
import { Icon } from "./Icon";
import { toast } from "./Toast";
import { ErrorNote } from "./ui";

function dismissedAt(token: string): number {
  try { return Number(localStorage.getItem(carryDismissKey(token)) ?? "-1"); } catch { return -1; }
}

/**
 * Items on the private Personal list that this exchange's Santa can't see yet. One tap copies
 * them (the Personal list is untouched); nothing is shared without the tap. "Not now" hides
 * the prompt until the number of unshared items changes.
 */
export function CarryOverPrompt({ token, view, reload }: { token: string; view: MyView; reload: () => Promise<void> }) {
  const { items } = usePersonalList();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hiddenAt, setHiddenAt] = useState(() => dismissedAt(token));
  const lock = useRef(false);
  if (!view.me.takes_part) return null;
  const pending = unsharedItems(items, view.my_wishlist);
  if (!pending.length || hiddenAt === pending.length) return null;
  const name = view.exchange.name;
  const add = async () => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    let count = 0;
    try {
      for (const w of pending) {
        await api.saveWish(token, { title: w.title, url: w.url ?? "", price: w.price ?? "", notes: w.notes ?? "", image_url: w.image_url });
        count++;
      }
      await reload();
      toast(`Added ${count} item${count === 1 ? "" : "s"} to your ${name} list`);
    } catch {
      await reload().catch(() => {});
      setError(`Added ${count} of ${pending.length}. Check your connection and tap again for the rest.`);
    } finally { lock.current = false; setBusy(false); }
  };
  const later = () => {
    try { localStorage.setItem(carryDismissKey(token), String(pending.length)); } catch { /* ignore */ }
    setHiddenAt(pending.length);
  };
  const n = pending.length;
  return (
    <section className="empty-card carry-over" aria-label="Items your Santa can't see yet">
      <p><strong>{n} {n === 1 ? "item" : "items"} on your private list {n === 1 ? "isn't" : "aren't"} on your {name} list yet.</strong> Your Santa can only see your {name} list.</p>
      <ul className="carry-over__list">{pending.slice(0, 4).map((w) => <li key={w.id}>{w.title}</li>)}{n > 4 && <li>and {n - 4} more</li>}</ul>
      <ErrorNote>{error}</ErrorNote>
      <button type="button" className="btn btn--red btn--pill btn--block" disabled={busy} onClick={() => void add()}>
        <Icon name="gift" size={18} /> {busy ? "Adding…" : `Add ${n === 1 ? "this item" : `these ${n} items`} to your ${name} list so your Santa sees ${n === 1 ? "it" : "them"}`}
      </button>
      <button type="button" className="link-button" disabled={busy} onClick={later}>Not now</button>
    </section>
  );
}

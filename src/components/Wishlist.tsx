import { useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { hostOf, safeHref } from "../lib/format";
import type { WishItem } from "../lib/types";
import { ErrorNote, Field } from "./ui";

/** Read-only wishlist, shown to the person who drew you. */
export function WishList({ items }: { items: WishItem[] }) {
  return (
    <ul className="wishes">
      {items.map((w) => (
        <li key={w.id} className="wish">
          <WishBody item={w} />
        </li>
      ))}
    </ul>
  );
}

function WishBody({ item }: { item: WishItem }) {
  const href = safeHref(item.url);
  return (
    <div className="wish__body">
      <div className="wish__head">
        <span className="wish__title">{item.title}</span>
        {item.price && <span className="wish__price">{item.price}</span>}
      </div>
      {item.notes && <p className="wish__notes">{item.notes}</p>}
      {href && (
        <a className="wish__link" href={href} target="_blank" rel="noopener noreferrer">
          View on {hostOf(href)}
        </a>
      )}
    </div>
  );
}

type Draft = { id?: string; title: string; url: string; price: string; notes: string };
const empty: Draft = { title: "", url: "", price: "", notes: "" };

/** Your own wishlist, editable. */
export function WishlistEditor({ token, items, onChange }: { token: string; items: WishItem[]; onChange: () => Promise<void> }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    setError("");
    try {
      await api.saveWish(token, draft);
      await onChange();
      setDraft(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    try {
      await api.deleteWish(token, id);
      await onChange();
    } finally {
      setBusy(false);
    }
  };

  const form = draft && (
    <form className="wish-form" onSubmit={save}>
      <Field label="What would you like?" required maxLength={120} autoFocus value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Wool socks, size M" />
      <Field label="Link" optional inputMode="url" maxLength={500} value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} placeholder="https://" />
      <div className="field-row">
        <Field label="Price" optional maxLength={30} value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} placeholder="$25" />
        <Field label="Notes" optional maxLength={300} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Any colour but yellow" />
      </div>
      <ErrorNote>{error}</ErrorNote>
      <div className="row">
        <button className="btn btn--primary" disabled={busy}>
          {draft.id ? "Save changes" : "Add to wishlist"}
        </button>
        <button type="button" className="btn btn--quiet" onClick={() => { setDraft(null); setError(""); }}>
          Cancel
        </button>
      </div>
    </form>
  );

  return (
    <div>
      {items.length === 0 && !draft && (
        <p className="muted">Your wishlist is empty. Add a few ideas so whoever draws you isn't guessing.</p>
      )}
      <ul className="wishes">
        {items.map((w) =>
          draft?.id === w.id ? (
            <li key={w.id} className="wish wish--editing">{form}</li>
          ) : (
            <li key={w.id} className="wish">
              <WishBody item={w} />
              <div className="wish__actions">
                <button type="button" className="btn btn--small btn--quiet" disabled={busy} onClick={() => setDraft({ id: w.id, title: w.title, url: w.url ?? "", price: w.price ?? "", notes: w.notes ?? "" })}>
                  Edit
                </button>
                <button type="button" className="btn btn--small btn--quiet" disabled={busy} onClick={() => remove(w.id)} aria-label={`Remove ${w.title}`}>
                  Remove
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
      {draft && !draft.id ? form : !draft && (
        <button type="button" className="btn" onClick={() => setDraft(empty)}>
          Add an item
        </button>
      )}
    </div>
  );
}

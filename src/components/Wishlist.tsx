import { useRef, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { hostOf, safeHref } from "../lib/format";
import { AFFILIATE_REL, isTaggedAmazonUrl } from "../lib/gifts/amazon";
import type { WishItem } from "../lib/types";
import { defaultWishDestination } from "../lib/wishTarget";
import { Sheet } from "./flow";
import { Icon } from "./Icon";
import { ErrorNote, Field } from "./ui";

/** A product photo if we found one for the link, otherwise a gift icon. */
function WishThumb({ item }: { item: WishItem }) {
  const [broken, setBroken] = useState(false);
  if (item.image_url && !broken) {
    return <img className="wish-row__img" src={item.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
  }
  return <span className="wish-row__img wish-row__img--empty"><Icon name="gift" size={22} /></span>;
}

type PurchaseControl = { purchased: boolean; disabled: boolean; toggle: () => void };
function WishRow({ item, onEdit, purchase }: { item: WishItem; onEdit?: () => void; purchase?: PurchaseControl }) {
  const href = safeHref(item.url);
  const body = (
    <>
      <WishThumb item={item} />
      <span className="wish-row__text">
        <span className="wish-row__title">{item.title}</span>
        <span className="wish-row__meta">
          {item.price && <span className="wish-row__price">{item.price}</span>}
          {item.notes && <span className="wish-row__notes">{item.notes}</span>}
          {!item.price && !item.notes && href && <span className="wish-row__notes">{hostOf(href)}</span>}
        </span>
        {purchase?.purchased && <span className="wish-row__purchased">Purchased</span>}
      </span>
    </>
  );
  return (
    <li className="wish-row">
      {onEdit ? (
        <button type="button" className="wish-row__main" onClick={onEdit} aria-label={`Edit ${item.title}`}>{body}</button>
      ) : (
        <span className="wish-row__main">{body}</span>
      )}
      {purchase && <button type="button" className={`round-btn wish-row__purchase${purchase.purchased ? " is-purchased" : ""}`} disabled={purchase.disabled} aria-pressed={purchase.purchased} aria-label={`Mark ${item.title} ${purchase.purchased ? "as not purchased" : "as purchased"}`} onClick={purchase.toggle}><Icon name={purchase.purchased ? "check" : "bag"} size={20}/></button>}
      {href && (
        <a className="wish-row__link" href={href} target="_blank" rel={isTaggedAmazonUrl(href) ? AFFILIATE_REL : "noopener noreferrer"} aria-label={`Open ${item.title} on ${hostOf(href)}`}>
          <Icon name="external" size={18} />
        </a>
      )}
    </li>
  );
}

/** Read-only wishlist, shown to the person who drew you. */
export function WishList({ items, purchase }: { items: WishItem[]; purchase?: { marked: ReadonlySet<string>; busy: boolean; toggle: (item: WishItem) => void } }) {
  return (
    <ul className="wish-rows">
      {items.map((w) => <WishRow key={w.id} item={w} purchase={purchase && { purchased: purchase.marked.has(w.id), disabled: purchase.busy, toggle: () => purchase.toggle(w) }} />)}
    </ul>
  );
}

type Draft = { id?: string; title: string; url: string; price: string; notes: string; image_url?: string | null };
const empty: Draft = { title: "", url: "", price: "", notes: "" };

/** Your own wishlist: tap an item to edit it; the + button (or `adding`) opens the add sheet. */
export function WishlistEditor({ token, items, onChange, adding, setAdding, personalSave, personalDelete, exchangeTarget }: {
  token?: string;
  personalSave?: (draft: Draft) => void | Promise<void>;
  personalDelete?: (id: string) => void | Promise<void>;
  /** When adding from the Personal list while in an exchange, new items default to the
   * exchange list Santa sees; Personal-only is an explicit choice in the add sheet. */
  exchangeTarget?: { token: string; name: string };
  items: WishItem[];
  onChange: () => Promise<void>;
  adding: boolean;
  setAdding: (v: boolean) => void;
}) {
  const lock = useRef(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState<"" | "photo" | "save" | "delete">("");
  const [error, setError] = useState("");
  const [destination, setDestination] = useState<"exchange" | "personal">(() => defaultWishDestination(Boolean(exchangeTarget)));
  const open = draft ?? (adding ? empty : null);
  const close = () => {
    setDraft(null);
    setAdding(false);
    setError("");
    setDestination(defaultWishDestination(Boolean(exchangeTarget)));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!open || lock.current) return;
    lock.current = true;
    setError("");
    try {
      let image = open.image_url ?? null;
      const prev = items.find((i) => i.id === open.id);
      if (prev && prev.url !== open.url.trim()) image = null;
      if (open.url.trim() && (!prev || prev.url !== open.url.trim() || !image)) {
        setBusy("photo");
        image = await api.linkImage(open.url.trim());
      }
      if (!open.url.trim()) image = null;
      setBusy("save");
      if (personalSave && exchangeTarget && !open.id && destination === "exchange") {
        await api.saveWish(exchangeTarget.token, { title: open.title, url: open.url, price: open.price, notes: open.notes, image_url: image });
      } else if (personalSave) await personalSave({ ...open, image_url: image });
      else if (token) await api.saveWish(token, { ...open, image_url: image });
      await onChange();
      close();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      lock.current = false;
      setBusy("");
    }
  };

  const remove = async () => {
    if (!open?.id || lock.current) return;
    lock.current = true;
    setBusy("delete");
    try {
      if (personalDelete) await personalDelete(open.id);
      else if (token) await api.deleteWish(token, open.id);
      await onChange();
      close();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      lock.current = false;
      setBusy("");
    }
  };

  return (
    <div>
      {items.length === 0 ? (
        <div className="empty-wish">
          <span className="empty-wish__icon"><Icon name="heart" size={26} /></span>
          <p><strong>Your list is empty.</strong> {personalSave ? "Save gift ideas here, even before you join an exchange." : "Add a few ideas so whoever draws you isn't guessing. Paste a link and we'll grab the product photo."}</p>
          <button type="button" className="btn btn--red btn--pill" onClick={() => setAdding(true)}><Icon name="plus" size={18} /> Add an item</button>
        </div>
      ) : (
        <ul className="wish-rows">
          {items.map((w) => (
            <WishRow key={w.id} item={w} onEdit={() => setDraft({ id: w.id, title: w.title, url: w.url ?? "", price: w.price ?? "", notes: w.notes ?? "", image_url: w.image_url })} />
          ))}
        </ul>
      )}

      <Sheet open={open !== null} onClose={close} title={open?.id ? "Edit item" : "Add to your wishlist"}>
        {open && (
          <form className="form-stack" onSubmit={save}>
            <Field label="What would you like?" required maxLength={120} autoFocus value={open.title} onChange={(e) => setDraft({ ...open, title: e.target.value })} placeholder="Canvas tote bag" />
            <Field label="Link" optional inputMode="url" maxLength={500} value={open.url} onChange={(e) => setDraft({ ...open, url: e.target.value })} placeholder="https://" hint={personalSave ? "Optional product link." : "We’ll fetch the product photo from the page."} />
            <div className="field-row">
              <Field label="Price" optional maxLength={30} value={open.price} onChange={(e) => setDraft({ ...open, price: e.target.value })} placeholder="$38.00" />
              <Field label="Notes" optional maxLength={300} value={open.notes} onChange={(e) => setDraft({ ...open, notes: e.target.value })} placeholder="Size M, any colour" />
            </div>
            {personalSave && exchangeTarget && !open.id && (
              <fieldset className="wish-destination">
                <legend className="ffield__label">Add to</legend>
                <label className="check"><input type="radio" name="wish-destination" checked={destination === "exchange"} onChange={() => setDestination("exchange")} /><span>{exchangeTarget.name}<small>Your Santa sees this list</small></span></label>
                <label className="check"><input type="radio" name="wish-destination" checked={destination === "personal"} onChange={() => setDestination("personal")} /><span>Personal only<small>Private. Your Santa can't see it</small></span></label>
              </fieldset>
            )}
            <ErrorNote>{error}</ErrorNote>
            <button className="btn btn--red btn--pill btn--block btn--large" disabled={busy !== ""}>
              {busy === "photo" ? "Finding a photo…" : busy === "save" ? "Saving…" : open.id ? "Save changes" : personalSave && exchangeTarget && destination === "exchange" ? `Add to ${exchangeTarget.name}` : "Add to wishlist"}
            </button>
            {open.id && (
              <button type="button" className="btn btn--quiet btn--danger btn--block" disabled={busy !== ""} onClick={remove}>
                <Icon name="trash" size={18} /> Remove from list
              </button>
            )}
          </form>
        )}
      </Sheet>
    </div>
  );
}

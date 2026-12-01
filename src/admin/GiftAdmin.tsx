import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AccountMode } from "../components/AccountMode";
import { ProductCard } from "../components/gifts";
import { Icon } from "../components/Icon";
import { Toaster } from "../components/Toast";
import { ADDED_CATEGORIES, addedToProduct, type AddedCategory, type AddedGift } from "../lib/gifts/added";
import { AFFILIATE_REL, amazonUrl, approxPrice, checkGiftImage, parseAsin } from "../lib/gifts/amazon";
import { CATEGORIES, GUIDES, tierOf } from "../lib/gifts/catalog";
import { signOut } from "../auth/account";
import { adminRpc } from "../auth/session";
import { AdminPassword } from "./AdminPassword";

type Draft = { id: string | null; link: string; title: string; brand: string; price: string; category: AddedCategory; image: string };
const EMPTY: Draft = { id: null, link: "", title: "", brand: "", price: "", category: "trending", image: "" };
const label = (c: string) => CATEGORIES.find((x) => x.id === c)?.label ?? c;

function validate(d: Draft) {
  const asin = parseAsin(d.link);
  const price = Number(d.price.replace(/[$,\s]/g, ""));
  const img = checkGiftImage(d.image, asin);
  const errors: Partial<Record<keyof Draft, string>> = {};
  if (!asin) errors.link = d.link.trim() ? "Paste a full amazon.com product link (…/dp/ASIN) or the 10-character ASIN. Short amzn.to links don't work." : "Required.";
  if (d.title.trim().length < 2) errors.title = "Required.";
  if (!(price > 0 && price < 100000)) errors.price = "Enter the price in dollars, e.g. 34.99.";
  if (img.error) errors.image = img.error;
  return { asin, price, image: img.value, errors, ok: Object.keys(errors).length === 0 };
}

/** German's gift admin: add, preview, edit and delete the gifts he adds to the public guide. */
export default function GiftAdmin() {
  const [gifts, setGifts] = useState<AddedGift[] | null>(null);
  const [d, setD] = useState<Draft>(EMPTY);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const v = useMemo(() => validate(d), [d]);

  const load = () => adminRpc<AddedGift[]>("admin_list_gifts").then(setGifts, (e: Error) => setMsg({ ok: false, text: e.message }));
  useEffect(() => {
    void load();
  }, []);

  const set = (k: keyof Draft) => (e: { target: { value: string } }) => setD((c) => ({ ...c, [k]: e.target.value }));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!v.ok || !v.asin) return;
    setBusy(true);
    setMsg(null);
    try {
      await adminRpc("admin_save_gift", { p_id: d.id, p_asin: v.asin, p_title: d.title.trim(), p_brand: d.brand.trim() || null, p_price: v.price, p_category: d.category, p_image_url: v.image });
      setMsg({ ok: true, text: d.id ? "Saved. The guide shows it on the next visit." : "Added to the Gift Guide." });
      setD(EMPTY);
      setTouched(false);
      await load();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };
  const edit = (g: AddedGift) => {
    setD({ id: g.id ?? null, link: amazonUrl(g.asin), title: g.title, brand: g.brand ?? "", price: String(g.price), category: g.category, image: g.image_url ?? "" });
    setMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const remove = async (g: AddedGift) => {
    if (!g.id || !confirm(`Delete “${g.title}” from the Gift Guide?`)) return;
    try {
      await adminRpc("admin_delete_gift", { p_id: g.id });
      if (d.id === g.id) setD(EMPTY);
      await load();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
  };

  const preview = v.asin && d.title.trim()
    ? addedToProduct({ asin: v.asin, title: d.title.trim(), brand: d.brand.trim() || null, price: v.price > 0 ? v.price : 0, category: d.category, image_url: v.image })
    : null;
  const tier = v.price > 0 ? GUIDES.find((g) => g.id === tierOf(v.price))?.label : null;
  const err = (k: keyof Draft) => touched && v.errors[k] ? <small className="adm-field__err">{v.errors[k]}</small> : null;

  return (
    <main className="adm adm--workspace">
        <div className="adm__toolbar">
          <AccountMode admin />
          <button type="button" className="btn btn--outline btn--small" onClick={signOut}>Sign out</button>
        </div>
        <div className="adm__head">
          <div>
            <h1 className="adm__title">Gift admin</h1>
            <p className="muted">Gifts you add here appear in the public Gift Guide after the hand-picked ones, with $25–50 gifts listed first.</p>
          </div>
        </div>

        <AdminPassword />

        <div className="adm__grid">
          <form className="adm-card" onSubmit={save} noValidate>
            <h2 className="adm-card__title">{d.id ? "Edit gift" : "Add a gift"}</h2>
            <label className="adm-field">
              <span>Amazon link or ASIN</span>
              <input value={d.link} onChange={set("link")} placeholder="Amazon product link or ASIN" inputMode="url" />
              {v.asin ? <small className="adm-field__ok">Links to {amazonUrl(v.asin)}</small> : err("link")}
            </label>
            <label className="adm-field">
              <span>Title</span>
              <input value={d.title} onChange={set("title")} maxLength={140} />
              {err("title")}
            </label>
            <div className="adm-row">
              <label className="adm-field">
                <span>Brand <em>optional</em></span>
                <input value={d.brand} onChange={set("brand")} maxLength={60} />
              </label>
              <label className="adm-field">
                <span>Price (USD)</span>
                <input value={d.price} onChange={set("price")} inputMode="decimal" placeholder="34.99" />
                {tier ? <small className="adm-field__ok">Shows in “{tier}”</small> : err("price")}
              </label>
            </div>
            <label className="adm-field">
              <span>Category</span>
              <select value={d.category} onChange={set("category")}>
                {ADDED_CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
              </select>
            </label>
            <label className="adm-field">
              <span>Image URL <em>optional</em></span>
              <input value={d.image} onChange={set("image")} placeholder="Blank = Amazon's official image for this ASIN" inputMode="url" />
              {v.errors.image ? <small className="adm-field__err">{v.errors.image}</small> : <small className="muted">A brand's own photo, or leave blank. Scraped Amazon /images/I/ links aren't allowed.</small>}
            </label>
            <div className="adm-actions">
              <button className="btn btn--red btn--pill" disabled={busy}>{d.id ? "Save changes" : "Add to Gift Guide"}</button>
              {d.id && <button type="button" className="btn btn--outline btn--pill" onClick={() => setD(EMPTY)}>Cancel</button>}
            </div>
            {msg && <p className={msg.ok ? "adm-note" : "adm-error"} role="status">{msg.text}</p>}
          </form>

          <section className="adm-preview" aria-label="Preview">
            <h2 className="adm-card__title">Preview</h2>
            {preview ? <ul className="gg-grid adm-preview__grid"><ProductCard product={preview} /></ul> : <p className="muted">Paste a link and a title to see the card exactly as shoppers will.</p>}
          </section>
        </div>

        <section className="adm-card">
          <h2 className="adm-card__title">Your added gifts {gifts && <span className="muted">({gifts.length})</span>}</h2>
          {gifts === null ? <p className="muted">Loading…</p> : gifts.length === 0 ? <p className="muted">None yet. The guide shows only the hand-picked gifts.</p> : (
            <ul className="adm-list">
              {gifts.map((g) => (
                <li key={g.id} className="adm-list__row">
                  <span className="adm-list__name">
                    <strong>{g.title}</strong>
                    <small>{[g.brand, approxPrice(Number(g.price)), label(g.category), g.asin].filter(Boolean).join(" · ")}</small>
                  </span>
                  <a className="round-btn" href={amazonUrl(g.asin)} target="_blank" rel={AFFILIATE_REL} aria-label="Open on Amazon"><Icon name="external" size={16} /></a>
                  <button type="button" className="round-btn" onClick={() => edit(g)} aria-label={`Edit ${g.title}`}><Icon name="edit" size={16} /></button>
                  <button type="button" className="round-btn" onClick={() => remove(g)} aria-label={`Delete ${g.title}`}><Icon name="trash" size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </section>
      <Toaster />
    </main>
  );
}

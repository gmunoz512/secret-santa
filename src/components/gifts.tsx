import { useState } from "react";
import { api } from "../lib/api";
import { CATEGORIES, type Product } from "../lib/gifts/catalog";
import { AFFILIATE_REL, amazonUrl, approxPrice, productImages } from "../lib/gifts/amazon";
import { useGroups, type Group } from "../lib/groups";
import { savePersonal, usePersonalItems, wishSignature } from "../lib/personal";
import { Sheet } from "./flow";
import { Icon, type IconName } from "./Icon";
import { toast } from "./Toast";

const CATEGORY_ICON: Record<string, IconName> = {
  tech: "bolt", home: "home", kids: "sparkle", treats: "gift", her: "heart", him: "user", stocking: "bag", trending: "sparkle", new: "sparkle",
};
const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? "";
const mainCategory = (p: Product) => p.categories.find((c) => c !== "trending" && c !== "new") ?? p.categories[0];

/** The statement Amazon requires, shown next to every set of product links. */
export function Disclosure({ onReadMore }: { onReadMore: () => void }) {
  return (
    <p className="gg-disclosure">
      <span className="gg-disclosure__art" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M7 19 23 4h10a3 3 0 0 1 3 3v10L20 34a3 3 0 0 1-4 0L7 25a4 4 0 0 1 0-6Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"/><circle cx="29" cy="11" r="2" fill="currentColor"/><path d="M19 24c-6-1-8-7-4-9 2-1 4 0 5 2 2-2 5-2 6 0 2 4-3 6-7 7Z" fill="#9b1c1f"/></svg></span>
      <span className="gg-disclosure__copy">We may earn commissions from these links at no extra cost to you.{" "}
      <button type="button" className="link-btn" onClick={onReadMore}>Read more</button></span>
    </p>
  );
}

export function DisclosureSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="About these links">
      <div className="gg-sheet-copy">
        <p><strong>As an Amazon Associate I earn from qualifying purchases.</strong></p>
        <p>Santaclo is free to use. When you buy something through a "View on Amazon" link, Amazon may pay us a small commission. You pay the same price either way.</p>
        <p>We pick these gifts by hand. Prices are approximate and come from Amazon when we chose them, so the price on Amazon may be different. Amazon has the final say on price and availability.</p>
        <p>We don't share your exchanges, wishlists or name with Amazon. Amazon's own privacy notice applies once you're on their site.</p>
      </div>
      <button type="button" className="btn btn--green btn--block btn--pill" onClick={onClose}>Got it</button>
    </Sheet>
  );
}

/** Exchanges this device takes part in, i.e. the wishlists you can add to. */
function useMyWishlists(): Group[] {
  const { groups } = useGroups();
  return (groups ?? []).filter((g) => g.view && g.view.me.takes_part);
}

function onList(g: Group, asin: string) {
  return g.view!.my_wishlist.some((w) => w.url?.includes(`/dp/${asin}`));
}

/** One-tap "Add to my wishlist": straight in with one exchange, a picker with several. */
export function AddToWishlist({ product, compact }: { product: Product; compact?: boolean }) {
  const { reload } = useGroups();
  const lists = useMyWishlists();
  const personal = usePersonalItems();
  const item = { title: product.name, url: amazonUrl(product.asin), price: approxPrice(product.price), notes: product.brand, image_url: productImages(product)[0] };
  const alreadyPersonal = personal.some(w => wishSignature(w) === wishSignature(item));
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);

  const add = async (g: Group) => {
    setPicking(false);
    if (onList(g, product.asin)) {
      toast(`Already on your list for ${g.view!.exchange.name}`);
      return;
    }
    setBusy(true);
    try {
      await api.saveWish(g.saved.token, {
        title: product.name,
        url: amazonUrl(product.asin),
        price: approxPrice(product.price),
        notes: `${product.brand === "Books" ? "Book" : product.brand}, from the Santaclo gift guide`,
        image_url: productImages(product)[0],
      });
      setAdded(true);
      toast(`Added to your wishlist for ${g.view!.exchange.name}`);
      void reload();
    } catch {
      toast("Couldn't add that just now. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  const onClick = () => setPicking(true);
  const addPersonal = () => { try { if (!alreadyPersonal) savePersonal(item); setAdded(true); setPicking(false); toast(alreadyPersonal ? "Already on your personal list" : "Added to your personal wishlist"); } catch (e) { toast((e as Error).message); } };
  const label = added ? "On your wishlist" : busy ? "Adding…" : compact ? "Wishlist" : "Add to my wishlist";

  return (
    <>
      <button type="button" className={`btn btn--outline btn--small gg-wish${added ? " is-added" : ""}`} onClick={onClick} disabled={busy} aria-label={`Add ${product.name} to my wishlist`}>
        <Icon name={added ? "check" : "heart"} size={16} />
        {label}
      </button>
      <Sheet open={picking} onClose={() => setPicking(false)} title="Add to which wishlist?">
        <p className="muted gg-sheet-lead">{product.name}</p>
        <div className="gg-pick">
          <button type="button" className="gg-pick__row" onClick={addPersonal}>
            <span className="group-card__icon"><Icon name="heart" size={20} /></span>
            <span className="gg-pick__text"><strong>Personal wishlist</strong><small>{alreadyPersonal ? "Already on this list" : "Private · saved in this browser"}</small></span>
            <Icon name={alreadyPersonal ? "check" : "plus"} size={18} />
          </button>
          {lists.map(g => <button key={g.saved.token} type="button" className="gg-pick__row" onClick={() => void add(g)}>
            <span className="group-card__icon"><Icon name="gift" size={20} /></span>
            <span className="gg-pick__text"><strong>{g.view!.exchange.name}</strong><small>{onList(g, product.asin) ? "Already on this list" : `${g.view!.my_wishlist.length} items so far`}</small></span>
            <Icon name={onList(g, product.asin) ? "check" : "plus"} size={18} />
          </button>)}
        </div>
      </Sheet>
    </>
  );
}

/**
 * Product photo, hotlinked (never copied): tries each URL from productImages() in turn,
 * treating a load error or Amazon's 1x1 "no image" pixel as a miss, then falls back to an icon.
 */
export function ProductImage({ product, eager }: { product: Product; eager?: boolean }) {
  const sources = productImages(product);
  const [i, setI] = useState(0);
  const cat = mainCategory(product);
  const next = () => setI((n) => n + 1);
  return (
    <span className="gg-img">
      {i < sources.length ? (
        <img
          key={sources[i]}
          src={sources[i]}
          alt={product.name}
          width={250}
          height={250}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(e) => e.currentTarget.naturalWidth < 2 && next()}
          onError={next}
        />
      ) : (
        <span className="gg-img__fallback" role="img" aria-label={product.name}>
          <Icon name={CATEGORY_ICON[cat] ?? "gift"} size={34} />
        </span>
      )}
    </span>
  );
}

/** Product tile: photo, the facts, and two actions. */
export function ProductCard({ product }: { product: Product }) {
  const cat = mainCategory(product);
  return (
    <li className={`gg-card gg-card--${cat}`}>
      <a className="gg-card__media" href={amazonUrl(product.asin)} target="_blank" rel={AFFILIATE_REL} tabIndex={-1} aria-hidden="true">
        <ProductImage product={product} />
      </a>
      <div className="gg-card__top">
        <span className="gg-card__cat"><Icon name={CATEGORY_ICON[cat] ?? "gift"} size={14} />{categoryLabel(cat)}</span>
        <span className="gg-card__brand">{product.brand}</span>
      </div>
      <h3 className="gg-card__name">{product.name}</h3>
      <p className="gg-card__price">
        <strong>{approxPrice(product.price)}</strong>
        <span>{product.price === null ? "you choose" : "price may change"}</span>
      </p>
      <div className="gg-card__actions">
        <a className="btn btn--green btn--small gg-card__buy" href={amazonUrl(product.asin)} target="_blank" rel={AFFILIATE_REL}>
          View on Amazon <Icon name="external" size={14} />
        </a>
        <AddToWishlist product={product} />
      </div>
    </li>
  );
}

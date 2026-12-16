import { useState } from "react";
import { api } from "../lib/api";
import { CATEGORIES, GUIDES, type Product, type TierId } from "../lib/gifts/catalog";
import { AFFILIATE_REL, amazonSearchUrl, amazonUrl, floorPrice, productImages, shortDate } from "../lib/gifts/amazon";
import { RECOMMENDED_BUDGETS } from "../lib/gifts/recommended";
import { useGroups, type Group } from "../lib/groups";
import { wishSignature, type WishDraft } from "../lib/personal";
import { saveMyPersonal, usePersonalList } from "../lib/cloudPersonal";
import { pickerOrder } from "../lib/wishTarget";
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
        <p>We pick these gifts by hand and sort them into budget guides. Prices are what the retailer listed when we last checked, rounded down to the whole dollar (so $39.28 shows as "$39~"), and "Sale" means Amazon was showing a discount then. Prices change often: tap the View button to see today's price. The retailer has the final say on price and availability.</p>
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

function onList(g: Group, item: WishDraft, asin?: string) {
  return g.view!.my_wishlist.some((w) => asin ? w.url?.includes(`/dp/${asin}`) : wishSignature(w) === wishSignature(item));
}

/** One-tap "Add to my wishlist": straight in with one exchange, a picker with several. */
export function AddToWishlist({ product, compact }: { product: Product; compact?: boolean }) {
  const item = { title: product.name, url: product.retailer?.url ?? amazonUrl(product.asin), price: floorPrice(product.price), notes: product.brand, image_url: productImages(product)[0] };
  return <WishlistAction item={item} asin={product.retailer ? undefined : product.asin} compact={compact} exchangeNotes={`${product.brand === "Books" ? "Book" : product.brand}, from the Santaclo gift guide`} />;
}

function WishlistAction({ item, asin, compact, exchangeNotes }: { item: WishDraft; asin?: string; compact?: boolean; exchangeNotes?: string }) {
  const { reload } = useGroups();
  const lists = useMyWishlists();
  const { items: personal, account } = usePersonalList();
  const alreadyPersonal = personal.some(w => wishSignature(w) === wishSignature(item));
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);

  const add = async (g: Group) => {
    setPicking(false);
    if (onList(g, item, asin)) {
      toast(`Already on your list for ${g.view!.exchange.name}`);
      return;
    }
    setBusy(true);
    try {
      await api.saveWish(g.saved.token, { ...item, notes: exchangeNotes ?? item.notes });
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
  const addPersonal = async () => { setBusy(true); try { if (!alreadyPersonal) await saveMyPersonal(item); setAdded(true); setPicking(false); toast(alreadyPersonal ? "Already on your personal list" : lists.length ? "Saved to your private list. Your Santa can't see it." : "Added to your personal wishlist"); } catch (e) { toast((e as Error).message); } finally { setBusy(false); } };
  const label = added ? "On your wishlist" : busy ? "Adding…" : compact ? "Wishlist" : "Add to my wishlist";

  return (
    <>
      <button type="button" className={`btn btn--outline btn--small gg-wish${added ? " is-added" : ""}`} onClick={onClick} disabled={busy} aria-label={`Add ${item.title} to my wishlist`}>
        <Icon name={added ? "check" : "heart"} size={16} />
        {label}
      </button>
      <Sheet open={picking} onClose={() => setPicking(false)} title="Add to which wishlist?">
        <p className="muted gg-sheet-lead">{item.title}</p>
        <div className="gg-pick">
          {pickerOrder(lists).map((row) => row.kind === "personal" ? (
            <button key="personal" type="button" className="gg-pick__row" disabled={busy} onClick={() => void addPersonal()}>
              <span className="group-card__icon"><Icon name="heart" size={20} /></span>
              <span className="gg-pick__text"><strong>{lists.length ? "Personal list (private)" : "Personal wishlist"}</strong><small>{alreadyPersonal ? "Already on this list" : lists.length ? "Only you see it · your Santa won't" : account ? "Private · synced to your account" : "Private · saved in this browser"}</small></span>
              <Icon name={alreadyPersonal ? "check" : "plus"} size={18} />
            </button>
          ) : (
            <button key={row.group.saved.token} type="button" className="gg-pick__row" onClick={() => void add(row.group)}>
              <span className="group-card__icon"><Icon name="gift" size={20} /></span>
              <span className="gg-pick__text"><strong>{row.group.view!.exchange.name}</strong><small>{onList(row.group, item, asin) ? "Already on this list" : `Your Santa sees this · ${row.group.view!.my_wishlist.length} so far`}</small></span>
              <Icon name={onList(row.group, item, asin) ? "check" : "plus"} size={18} />
            </button>
          ))}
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
  return <ProductImageSources key={JSON.stringify(sources)} product={product} sources={sources} eager={eager} />;
}

function ProductImageSources({ product, sources, eager }: { product: Product; sources: string[]; eager?: boolean }) {
  const [i, setI] = useState(0);
  const cat = mainCategory(product);
  // Ignore duplicate load/error events for an image already replaced.
  const next = () => setI((n) => n === i ? n + 1 : n);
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
          onLoad={(e) => (e.currentTarget.naturalWidth < 2 || e.currentTarget.naturalHeight < 2) && next()}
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

/**
 * The price slot. Prices are what Amazon showed when we last checked, rounded down to the
 * whole dollar with a "~" ($39.28 reads "$39~"). A gift Amazon has marked down gets a
 * "Sale" pill and the struck-through list price.
 */
export function PriceNote({ product }: { product: Product }) {
  if (product.price === null) return <p className="gg-card__price"><strong>Any amount</strong><span>you choose</span></p>;
  const sale = product.onSale === true;
  const was = sale && product.listPrice && floorPrice(product.listPrice) !== floorPrice(product.price) ? floorPrice(product.listPrice) : null;
  const asOf = shortDate(product.priceCheckedAt);
  return (
    <p className={`gg-card__price${sale ? " gg-card__price--sale" : ""}`}>
      <strong>{floorPrice(product.price)}</strong>
      {was && <s className="gg-card__was"><span className="visually-hidden">was </span>{was}</s>}
      {sale && <span className="gg-sale">Sale</span>}
      <span className="gg-card__asof">{asOf ? `as of ${asOf}` : "price may change"}</span>
    </p>
  );
}

/** Product tile: photo, the facts, and two actions. */
export function ProductCard({ product }: { product: Product }) {
  const cat = mainCategory(product);
  const buyUrl = product.retailer?.url ?? amazonUrl(product.asin);
  return (
    <li className={`gg-card gg-card--${cat}`}>
      <a className="gg-card__media" href={buyUrl} target="_blank" rel={AFFILIATE_REL} tabIndex={-1} aria-hidden="true">
        <ProductImage product={product} />
      </a>
      <div className="gg-card__top">
        <span className="gg-card__cat"><Icon name={CATEGORY_ICON[cat] ?? "gift"} size={14} />{categoryLabel(cat)}</span>
        <span className="gg-card__brand">{product.brand}</span>
      </div>
      <h3 className="gg-card__name">{product.name}</h3>
      <PriceNote product={product} />
      <div className="gg-card__actions">
        <a className="btn btn--green btn--small gg-card__buy" href={buyUrl} target="_blank" rel={product.retailer ? "noopener noreferrer" : AFFILIATE_REL}>
          View on {product.retailer?.name ?? "Amazon"} <Icon name="external" size={14} />
        </a>
        <AddToWishlist product={product} />
      </div>
    </li>
  );
}

/** Generic search destinations use the same boutique card shell, but never
 * represent a specific product, exact price or Amazon product photo. */
function ideaCategory(name: string, query: string, group: string): { label: string; tone: string; icon: IconName } {
  const text = (name + " " + query + " " + group).toLowerCase();
  if (/makeup|cosmetic|skincare|body care|body wash|hand cream|lip balm|fragrance|perfume|shower steamer|loccitane|occitane|cyklar|beauty|personal care|body scrub/.test(text)) return { label: "Beauty & care", tone: "her", icon: "heart" };
  if (/board game|card game|puzzle|lego|karaoke|gaming|games &|poker|monopoly|codenames/.test(text)) return { label: "Games & fun", tone: "treats", icon: "gift" };
  if (/kitchen|coffee|espresso|kettle|blender|fryer|cookware|mixer|waffle|frother|thermometer|griddle|nespresso|ninja|ice maker|food processor/.test(text)) return { label: "Kitchen", tone: "home", icon: "home" };
  if (/camping|outdoor|travel|luggage|hammock|tent|packing cube|cooler|headlamp/.test(text)) return { label: "Outdoor & travel", tone: "home", icon: "bag" };
  if (/technology|tech|speaker|headphone|earbud|wireless|charging|charger|projector|camera|airtag|digital|smartwatch|keyboard|power bank|monitor/.test(text)) return { label: "Tech", tone: "tech", icon: "bolt" };
  if (/gourmet|chocolate|hot sauce|snack|olive oil|popcorn|hot honey|tea sampler/.test(text)) return { label: "Gourmet", tone: "treats", icon: "gift" };
  if (/wellness|massage|massager|heated|toothbrush|flosser|grooming|shaver|sleep|pillow/.test(text)) return { label: "Wellness", tone: "her", icon: "heart" };
  return { label: "Home & lifestyle", tone: "home", icon: "home" };
}

export function RecommendationCard({ item, tier, group }: { item: { name: string; query: string }; tier: TierId; group: string }) {
  const category = ideaCategory(item.name, item.query, group);
  const budget = GUIDES.find(g => g.id === tier)?.label ?? "";
  const url = amazonSearchUrl(item.query, undefined, RECOMMENDED_BUDGETS[tier]);
  const wish: WishDraft = { title: item.name, url, price: "", notes: `Gift idea · suggested budget: ${budget}. Choose the exact item on Amazon.` };
  return (
    <li className={`gg-card gg-card--${category.tone} gg-card--idea`}>
      <a className="gg-card__media" href={url} target="_blank" rel={AFFILIATE_REL} tabIndex={-1} aria-hidden="true">
        <span className="gg-img gg-img--idea">
          <span className="gg-idea-art"><Icon name={category.icon} size={44} /><span>Gift idea</span></span>
        </span>
      </a>
      <div className="gg-card__top">
        <span className="gg-card__cat"><Icon name={category.icon} size={14} />{category.label}</span>
        <span className="gg-card__brand">Recommended</span>
      </div>
      <h3 className="gg-card__name">{item.name}</h3>
      <p className="gg-card__price"><strong>{budget}</strong><span>suggested budget</span></p>
      <div className="gg-card__actions">
        <a className="btn btn--green btn--small gg-card__buy" href={url} target="_blank" rel={AFFILIATE_REL} aria-label={`Browse ${item.name} on Amazon`}>View on Amazon <Icon name="external" size={14} /></a>
        <WishlistAction item={wish} />
      </div>
    </li>
  );
}

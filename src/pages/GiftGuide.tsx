import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AddToWishlist, Disclosure, DisclosureSheet, PriceNote, ProductCard, ProductImage } from "../components/gifts";
import { RetailerSearch } from "../components/RetailerSearch";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { BAND_PICKS, CATEGORIES, FEATURED_BRANDS, GUIDES, wishOfTheWeek, type CategoryId, type Product, type TierId } from "../lib/gifts/catalog";
import { AFFILIATE_REL, amazonUrl } from "../lib/gifts/amazon";
import { isFiltered, isSort, isSubRange, sortProducts, SORTS, SUB_RANGES, type GiftQuery, type SortId } from "../lib/gifts/filter";
import { getProductSource, loadProductSource } from "../lib/gifts/productSource";
import { Link } from "../lib/router";

const isCategory = (v: string | null): v is CategoryId => CATEGORIES.some((c) => c.id === v);
const isTier = (v: string | null): v is TierId => GUIDES.some((g) => g.id === v);

/** Cards per batch; "Show 24 more" adds the next batch. */
const PAGE_SIZE = 24;
/** Categories offered as quick chips inside a budget guide, in display order. */
const BAND_CHIPS: Exclude<CategoryId, "wish-of-the-week">[] = ["her", "him", "home", "tech", "treats", "kids"];
const chipLabel = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

function readQuery(search: URLSearchParams): GiftQuery {
  const cat = search.get("cat");
  const tier = search.get("budget");
  const brand = search.get("brand");
  return {
    text: search.get("q") ?? "",
    category: isCategory(cat) ? cat : null,
    tier: isTier(tier) ? tier : null,
    brand: brand && FEATURED_BRANDS.includes(brand) ? brand : null,
    range: tier === "25to50" && isSubRange(search.get("range")) ? (search.get("range") as GiftQuery["range"]) : null,
  };
}

/** Keep filters in the address so a filtered guide can be shared or reloaded. */
function writeQuery(q: GiftQuery, sort: SortId) {
  const p = new URLSearchParams();
  if (q.text?.trim()) p.set("q", q.text.trim());
  if (q.category) p.set("cat", q.category);
  if (q.tier) p.set("budget", q.tier);
  if (q.brand) p.set("brand", q.brand);
  if (q.range) p.set("range", q.range);
  if (sort !== "featured") p.set("sort", sort);
  const s = p.toString();
  history.replaceState(null, "", s ? `/gifts?${s}` : "/gifts");
}

function heading(q: GiftQuery): string {
  const parts = [
    q.category && CATEGORIES.find((c) => c.id === q.category)?.label,
    q.tier && GUIDES.find((g) => g.id === q.tier)?.label,
    q.brand,
    q.range && SUB_RANGES.find((r) => r.id === q.range)?.label,
  ].filter(Boolean);
  if (q.text?.trim()) return `Results for “${q.text.trim()}”${parts.length ? ` in ${parts.join(", ")}` : ""}`;
  return parts.length ? parts.join(" · ") : "All gifts";
}

/** The Gift Guide: hand-picked Amazon gifts by category, budget and brand. */
export function GiftGuide({ search }: { search: URLSearchParams }) {
  const [source, setSource] = useState(getProductSource);
  const [q, setQ] = useState<GiftQuery>(() => readQuery(search));
  const [text, setText] = useState(q.text ?? "");
  const [results, setResults] = useState<Product[] | null>(null);
  const [inTier, setInTier] = useState<Product[]>([]);
  const [sort, setSort] = useState<SortId>(() => {
    const v = search.get("sort");
    return isSort(v) ? v : "featured";
  });
  const [shown, setShown] = useState(PAGE_SIZE);
  const [about, setAbout] = useState(false);
  const resultsRef = useRef<HTMLElement>(null);
  const featured = useMemo(() => wishOfTheWeek(), []);
  const filtered = isFiltered(q);
  const count = results?.length ?? 0;
  const sorted = useMemo(() => (results ? sortProducts(results, sort) : []), [results, sort]);
  const picks = useMemo(
    () => (q.tier === "25to50" && !q.category && !q.brand && !q.range && !q.text?.trim()
      ? BAND_PICKS.map((a) => inTier.find((p) => p.asin === a)).filter((p): p is Product => !!p)
      : []),
    [q, inTier],
  );

  useEffect(() => {
    let live = true;
    void loadProductSource().then((s) => live && setSource(s));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    let live = true;
    void source.search(q).then((r) => {
      if (!live) return;
      setResults(r);
      setShown(PAGE_SIZE);
    });
    // Every gift in this budget guide (ignoring the category chip), for chip counts and picks.
    void source.search({ ...q, category: null }).then((r) => live && setInTier(r));
    return () => {
      live = false;
    };
  }, [q, source]);

  useEffect(() => {
    writeQuery(q, sort);
  }, [q, sort]);

  // Search as you type, a beat after the last key.
  useEffect(() => {
    const t = setTimeout(() => setQ((cur) => (cur.text === text ? cur : { ...cur, text })), 180);
    return () => clearTimeout(t);
  }, [text]);

  const pick = (next: Partial<GiftQuery>) => {
    setQ((cur) => ({ ...cur, ...next }));
    requestAnimationFrame(() => {
      const el = resultsRef.current;
      if (el && el.getBoundingClientRect().top > window.innerHeight * 0.55) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    pick({ text });
  };
  const clear = () => {
    setText("");
    setQ({ text: "", category: null, tier: null, brand: null, range: null });
    setSort("featured");
  };

  return (
    <Shell>
      <div className="gg">
        <header className="gg-head gg-head--festive">
          <img className="gg-head__art" src="/img/brand-gifts.webp" width={302} height={247} alt="" />
          <div className="gg-head__copy">
            <div className="festive-heading"><h1 className="gg-title">Gift Guide</h1><span className="festive-heading__rule" aria-hidden="true" /></div>
            <p className="muted gg-sub">Hand-picked gifts on Amazon, for every budget.</p>
          </div>
        </header>

        <form className="gg-search" role="search" onSubmit={submit}>
          <Icon name="search" size={20} />
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="What are you wishing for?" aria-label="Search gifts" enterKeyHint="search" />
          {text && (
            <button type="button" className="gg-search__clear" aria-label="Clear search" onClick={() => { setText(""); setQ((c) => ({ ...c, text: "" })); }}>
              <Icon name="close" size={16} />
            </button>
          )}
        </form>

        <section className="gg-section" aria-labelledby="gg-guides">
          <h2 className="gg-h2" id="gg-guides">Shop by Price</h2>
          <div className="gg-scroll gg-guides">
            {GUIDES.map((g) => (
              <button key={g.id} type="button" className="gg-guide" aria-pressed={q.tier === g.id} onClick={() => pick({ tier: q.tier === g.id ? null : g.id, range: null })}>
                <img src={g.image} alt="" width={640} height={480} loading="lazy" />
                <span className="gg-guide__label">
                  <strong>{g.label}</strong>
                  <small>{g.blurb}</small>
                </span>
              </button>
            ))}
          </div>
        </section>


        <div className="gg-wish-row">
          <Link href="/wishes?add=1" className="btn btn--red btn--pill gg-head__wish"><Icon name="plus" size={18} /> Wish</Link>
        </div>
        <section className="gg-section" aria-labelledby="gg-cat">
          <h2 className="gg-h2" id="gg-cat">Shop by Category</h2>
          <div className="gg-scroll gg-chips">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" className="gg-chip" aria-pressed={q.category === c.id} onClick={() => pick({ category: q.category === c.id ? null : c.id })}>
                {c.id === "wish-of-the-week" && <Icon name="sparkle" size={14} />}
                {c.label}
              </button>
            ))}
          </div>
        </section>

        <section className="gg-section" aria-labelledby="gg-brands">
          <h2 className="gg-h2" id="gg-brands">Shop by Brand</h2>
          <div className="gg-scroll gg-brands">
            {FEATURED_BRANDS.map((b) => (
              <button key={b} type="button" className="gg-brand" aria-pressed={q.brand === b} onClick={() => pick({ brand: q.brand === b ? null : b })}>
                {b}
              </button>
            ))}
          </div>
        </section>

        <Disclosure onReadMore={() => setAbout(true)} />

        {!filtered && featured && (
          <section className="gg-spot" aria-label="Wish of the Week">
            <a className="gg-spot__media" href={amazonUrl(featured.asin)} target="_blank" rel={AFFILIATE_REL} tabIndex={-1} aria-hidden="true">
              <ProductImage product={featured} eager />
            </a>
            <div className="gg-spot__body">
              <p className="gg-spot__eyebrow"><Icon name="sparkle" size={14} /> Wish of the Week</p>
              <h2 className="gg-spot__name">{featured.name}</h2>
              {featured.pitch && <p className="gg-spot__pitch">{featured.pitch}</p>}
              <PriceNote product={featured} />
              <div className="gg-card__actions">
                <a className="btn btn--green btn--small" href={amazonUrl(featured.asin)} target="_blank" rel={AFFILIATE_REL}>View on Amazon <Icon name="external" size={14} /></a>
                <AddToWishlist product={featured} />
              </div>
            </div>
          </section>
        )}

        {picks.length > 0 && (
          <section className="gg-section gg-band-picks" aria-labelledby="gg-picks">
            <div className="gg-band-picks__head">
              <h2 className="gg-h2" id="gg-picks"><Icon name="sparkle" size={16} /> Santaclo picks</h2>
              <p className="muted small">Eight $25 to $50 favorites we'd happily give.</p>
            </div>
            <ul className="gg-scroll gg-band-picks__row">
              {picks.map((p) => <ProductCard key={p.asin} product={p} />)}
            </ul>
          </section>
        )}

        <section className="gg-section gg-results" ref={resultsRef} aria-labelledby="gg-results">
          <div className="gg-results__head">
            <h2 className="gg-h2" id="gg-results">{heading(q)}</h2>
            <span className="muted gg-count" aria-live="polite">{results ? `${count} gift${count === 1 ? "" : "s"}` : ""}</span>
            {filtered && <button type="button" className="link-btn gg-clear" onClick={clear}>Clear filters</button>}
          </div>
          {(q.tier || count > PAGE_SIZE) && (
            <div className="gg-tools">
              {q.tier && (
                <div className="gg-scroll gg-tools__chips" role="group" aria-label="Narrow this guide">
                  <button type="button" className="gg-chip gg-chip--small" aria-pressed={!q.category} onClick={() => pick({ category: null })}>
                    All <span className="gg-chip__n">{inTier.length}</span>
                  </button>
                  {BAND_CHIPS.map((c) => {
                    const n = inTier.filter((p) => p.categories.includes(c)).length;
                    return n > 0 && (
                      <button key={c} type="button" className="gg-chip gg-chip--small" aria-pressed={q.category === c} onClick={() => pick({ category: q.category === c ? null : c })}>
                        {chipLabel(c)} <span className="gg-chip__n">{n}</span>
                      </button>
                    );
                  })}
                  {q.tier === "25to50" && SUB_RANGES.map((r) => (
                    <button key={r.id} type="button" className="gg-chip gg-chip--small gg-chip--range" aria-pressed={q.range === r.id} onClick={() => pick({ range: q.range === r.id ? null : r.id })}>
                      {r.label}
                    </button>
                  ))}
                </div>
              )}
              <label className="gg-sort">
                <span>Sort</span>
                <select value={sort} onChange={(e) => { setSort(e.target.value as SortId); setShown(PAGE_SIZE); }} aria-label="Sort gifts">
                  {SORTS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              </label>
            </div>
          )}
          {results && results.length === 0 && (
            <div className="empty-card gg-empty">
              <span className="group-card__icon"><Icon name="search" size={22} /></span>
              <div>
                <h3>Nothing matches yet</h3>
                <p className="muted">Try a broader word like “kitchen” or “game”, or clear a filter. We keep this list short and hand-picked.</p>
              </div>
              <button type="button" className="btn btn--outline btn--pill" onClick={clear}>Show all gifts</button>
            </div>
          )}
          {results && count > 0 && (
            <ul className="gg-grid">
              {sorted.slice(0, shown).map((p) => <ProductCard key={p.asin} product={p} />)}
            </ul>
          )}
          {count > shown && (
            <div className="gg-more">
              <p className="muted small" aria-live="polite">Showing {shown} of {count}</p>
              <button type="button" className="btn btn--outline btn--pill" onClick={() => setShown((n) => n + PAGE_SIZE)}>
                Show {Math.min(PAGE_SIZE, count - shown)} more
              </button>
            </div>
          )}
        </section>

        <section className="panel section-stack" aria-label="Other retailers"><div><h2 className="subhead">More places to shop</h2><p className="muted small">Search Target, Walmart, Etsy, Best Buy and Sephora independently of the Amazon gift catalog.</p></div><RetailerSearch initial={text}/></section>


        <p className="gg-foot muted">
          As an Amazon Associate I earn from qualifying purchases. Prices are rounded down and may have changed. Amazon sets prices and availability.{" "}
          <button type="button" className="link-btn" onClick={() => setAbout(true)}>How this works</button>
        </p>
        <DisclosureSheet open={about} onClose={() => setAbout(false)} />
      </div>
    </Shell>
  );
}

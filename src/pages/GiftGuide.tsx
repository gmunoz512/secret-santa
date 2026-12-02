import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AddToWishlist, Disclosure, DisclosureSheet, ProductCard, ProductImage } from "../components/gifts";
import { Icon } from "../components/Icon";
import { Shell } from "../components/Shell";
import { CATEGORIES, FEATURED_BRANDS, GUIDES, wishOfTheWeek, type CategoryId, type Product, type TierId } from "../lib/gifts/catalog";
import { AFFILIATE_REL, amazonSearchUrl, amazonUrl, approxPrice } from "../lib/gifts/amazon";
import { isFiltered, type GiftQuery } from "../lib/gifts/filter";
import { getProductSource, loadProductSource } from "../lib/gifts/productSource";
import { Link } from "../lib/router";
import { RECOMMENDED_BUDGETS, searchRecommendationGroups } from "../lib/gifts/recommended";

const isCategory = (v: string | null): v is CategoryId => CATEGORIES.some((c) => c.id === v);
const isTier = (v: string | null): v is TierId => GUIDES.some((g) => g.id === v);

function readQuery(search: URLSearchParams): GiftQuery {
  const cat = search.get("cat");
  const tier = search.get("budget");
  const brand = search.get("brand");
  return {
    text: search.get("q") ?? "",
    category: isCategory(cat) ? cat : null,
    tier: isTier(tier) ? tier : null,
    brand: brand && FEATURED_BRANDS.includes(brand) ? brand : null,
  };
}

/** Keep filters in the address so a filtered guide can be shared or reloaded. */
function writeQuery(q: GiftQuery) {
  const p = new URLSearchParams();
  if (q.text?.trim()) p.set("q", q.text.trim());
  if (q.category) p.set("cat", q.category);
  if (q.tier) p.set("budget", q.tier);
  if (q.brand) p.set("brand", q.brand);
  const s = p.toString();
  history.replaceState(null, "", s ? `/gifts?${s}` : "/gifts");
}

function heading(q: GiftQuery): string {
  const parts = [
    q.category && CATEGORIES.find((c) => c.id === q.category)?.label,
    q.tier && GUIDES.find((g) => g.id === q.tier)?.label,
    q.brand,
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
  const [about, setAbout] = useState(false);
  const resultsRef = useRef<HTMLElement>(null);
  const featured = useMemo(() => wishOfTheWeek(), []);
  const filtered = isFiltered(q);
  const recommendations = useMemo(() => q.category || q.brand ? [] : searchRecommendationGroups(q.text ?? "", q.tier), [q]);

  useEffect(() => {
    let live = true;
    void loadProductSource().then((s) => live && setSource(s));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    let live = true;
    void source.search(q).then((r) => live && setResults(r));
    writeQuery(q);
    return () => {
      live = false;
    };
  }, [q, source]);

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
    setQ({ text: "", category: null, tier: null, brand: null });
  };

  return (
    <Shell>
      <div className="gg">
        <header className="gg-head gg-head--festive">
          <img className="gg-head__art" src="/img/brand-gifts.webp" width={302} height={247} alt="" />
          <div className="gg-head__copy">
            <div className="festive-heading"><h1 className="gg-title">Gift Guide</h1><span className="festive-heading__rule" aria-hidden="true" /></div>
            <p className="muted gg-sub">Hand-picked gifts on Amazon, for every budget.</p>
            <Link href="/wishes?add=1" className="btn btn--red btn--pill gg-head__wish"><Icon name="plus" size={18} /> Wish</Link>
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
        <Disclosure onReadMore={() => setAbout(true)} />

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

        <section className="gg-section" aria-labelledby="gg-guides">
          <h2 className="gg-h2" id="gg-guides">Top Gift Guides</h2>
          <div className="gg-scroll gg-guides">
            {GUIDES.map((g) => (
              <button key={g.id} type="button" className="gg-guide" aria-pressed={q.tier === g.id} onClick={() => pick({ tier: q.tier === g.id ? null : g.id })}>
                <img src={g.image} alt="" width={640} height={480} loading="lazy" />
                <span className="gg-guide__label">
                  <strong>{g.label}</strong>
                  <small>{g.blurb}</small>
                </span>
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

        {!filtered && featured && (
          <section className="gg-spot" aria-label="Wish of the Week">
            <a className="gg-spot__media" href={amazonUrl(featured.asin)} target="_blank" rel={AFFILIATE_REL} tabIndex={-1} aria-hidden="true">
              <ProductImage product={featured} eager />
            </a>
            <div className="gg-spot__body">
              <p className="gg-spot__eyebrow"><Icon name="sparkle" size={14} /> Wish of the Week</p>
              <h2 className="gg-spot__name">{featured.name}</h2>
              {featured.pitch && <p className="gg-spot__pitch">{featured.pitch}</p>}
              <p className="gg-card__price"><strong>{approxPrice(featured.price)}</strong><span>price may change</span></p>
              <div className="gg-card__actions">
                <a className="btn btn--green btn--small" href={amazonUrl(featured.asin)} target="_blank" rel={AFFILIATE_REL}>View on Amazon <Icon name="external" size={14} /></a>
                <AddToWishlist product={featured} />
              </div>
            </div>
          </section>
        )}

        <section className="gg-section gg-results" ref={resultsRef} aria-labelledby="gg-results">
          <div className="gg-results__head">
            <h2 className="gg-h2" id="gg-results">{heading(q)}</h2>
            <span className="muted gg-count" aria-live="polite">{results ? `${results.length} gift${results.length === 1 ? "" : "s"}` : ""}</span>
            {filtered && <button type="button" className="link-btn gg-clear" onClick={clear}>Clear filters</button>}
          </div>
          {results && results.length === 0 && recommendations.length === 0 && (
            <div className="empty-card gg-empty">
              <span className="group-card__icon"><Icon name="search" size={22} /></span>
              <div>
                <h3>Nothing matches yet</h3>
                <p className="muted">Try a broader word like “kitchen” or “game”, or clear a filter. We keep this list short and hand-picked.</p>
              </div>
              <button type="button" className="btn btn--outline btn--pill" onClick={clear}>Show all gifts</button>
            </div>
          )}
          {results && results.length > 0 && (
            <ul className="gg-grid">
              {results.map((p) => <ProductCard key={p.asin} product={p} />)}
            </ul>
          )}
          {recommendations.length > 0 && (
            <section className="gg-section gg-recommended" aria-labelledby="gg-recommended">
              <h2 className="gg-h2" id="gg-recommended">Recommended</h2>
              <p className="muted">Explore more gift ideas on Amazon with the matching budget filter. Prices and availability vary; some searches may not have matching products.</p>
              <div className="gg-recommended__groups">
                {recommendations.map((group, i) => (
                  <details className="gg-recommended__group" key={`${group.tier}-${group.title}`} open={i === 0 || !!q.text?.trim()}>
                    <summary><span>{!q.tier && `${GUIDES.find(g => g.id === group.tier)?.label} · `}{group.title}</span><span className="muted gg-recommended__count">{group.items.length} ideas</span><Icon name="chevronRight" size={16} /></summary>
                    <ul className="gg-recommended__links">
                      {group.items.map(item => (
                        <li key={item.query}>
                          <a href={amazonSearchUrl(item.query, undefined, RECOMMENDED_BUDGETS[group.tier])} target="_blank" rel={AFFILIATE_REL}>
                            <span>{item.name}</span><Icon name="external" size={16} />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            </section>
          )}
        </section>

        <p className="gg-foot muted">
          As an Amazon Associate I earn from qualifying purchases. Prices are approximate and set by Amazon.{" "}
          <button type="button" className="link-btn" onClick={() => setAbout(true)}>How this works</button>
        </p>
        <DisclosureSheet open={about} onClose={() => setAbout(false)} />
      </div>
    </Shell>
  );
}

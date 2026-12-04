import { useState } from "react";
import { retailerSearches } from "../lib/gifts/retailers";
import { Icon } from "./Icon";
import { Sheet } from "./flow";
import { Link } from "../lib/router";

/** Separate shopping search; never forwards private exchange/wishlist data. */
export function RetailerSearch({ initial = "" }: { initial?: string }) {
  const [open,setOpen] = useState(false);
  const [query,setQuery] = useState("");
  const links = retailerSearches(query);
  return <>
    <button type="button" className="btn btn--outline btn--pill" onClick={() => { setQuery(initial.slice(0,120)); setOpen(true); }}><Icon name="bag" size={18}/> Shop other stores</button>
    <Sheet open={open} onClose={() => setOpen(false)} title="Shop other stores">
      <div className="form-stack">
        <p className="muted">Look for a gift at your preferred retailer. We link to store searches, not live product listings or price comparisons.</p>
        <label className="ffield"><span className="ffield__label">What are you looking for?</span><input className="ffield__input" type="search" value={query} onChange={e => setQuery(e.target.value)} maxLength={120} placeholder="Coffee mug, headphones, perfume…"/></label>
        {links.length ? <ul className="rows">{links.map(store => <li key={store.id}>
          <a className="row-item" href={store.href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" aria-label={`Search ${store.name}`}>
            <span className="group-card__icon"><Icon name="bag" size={18}/></span><span className="row-item__text"><span className="row-item__label">{store.name}</span><span className="row-item__sub">{store.description}</span></span><Icon name="external" size={18}/>
          </a>
        </li>)}</ul> : <p className="muted small">Enter a product or gift idea to see search links.</p>}
        <p className="muted small">Only the search words you enter are included in the link. Prices, shipping and availability are set by each retailer. These links are not affiliate links.</p>
        <Link className="btn btn--green btn--pill" href="/wishes?add=1" onClick={() => setOpen(false)}><Icon name="plus" size={18}/> Save a product link to my wishlist</Link>
      </div>
    </Sheet>
  </>;
}

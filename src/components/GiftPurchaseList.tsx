import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import type { WishItem } from "../lib/types";
import { WishList } from "./Wishlist";
import { ErrorNote } from "./ui";
import { Icon } from "./Icon";
import { Bow } from "./Art";

/** Only mounted after the giver has revealed their own match. */
export function GiftPurchaseList({ token, drawnAt, items }: { token: string; drawnAt?: string | null; items: WishItem[] }) {
  if (!drawnAt) return <WishList items={items}/>;
  return <PrivateList key={JSON.stringify([token,drawnAt])} token={token} drawnAt={drawnAt} items={items}/>;
}
function PrivateList({ token, drawnAt, items }: { token: string; drawnAt: string; items: WishItem[] }) {
  const [marked,setMarked] = useState<string[] | null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [attempt,setAttempt] = useState(0);
  const lock = useRef(false);
  const generation = useRef(0);
  const version = JSON.stringify(items.map(i => [i.id,i.title,i.url,i.price,i.notes]));
  useEffect(() => {
    let live = true;
    const refresh = () => {
      if (lock.current) return;
      const request = ++generation.current;
      void api.myGiftPurchases(token,drawnAt).then(result => {
        if (live && generation.current === request) { setMarked(result); setError(""); }
      }).catch(e => { if (live && generation.current === request) { setMarked(null); setError((e as Error).message); } });
    };
    refresh();
    window.addEventListener("focus",refresh);
    return () => { live = false; window.removeEventListener("focus",refresh); };
  }, [token,drawnAt,version,attempt]);
  const purchased = new Set(marked ?? []);
  const toggle = async (item: WishItem) => {
    if (lock.current || marked === null) return;
    lock.current = true; generation.current++; setBusy(true); setError("");
    try { setMarked(await api.setMyGiftPurchase(token,drawnAt,item,!purchased.has(item.id))); }
    catch(e) { setMarked(null); setError((e as Error).message); }
    finally { lock.current = false; setBusy(false); }
  };
  return <div className="section-stack gift-purchase">
    <p className="gift-purchase__intro">Mark the gifts you've purchased. Only you can see the marks, even on another device using your private link.</p>
    {marked !== null && <p role="status" className="gift-purchase__count"><Icon name="gift" size={20} /><span><strong>{items.filter(i => purchased.has(i.id)).length} / {items.length}</strong> purchased</span></p>}
    {error && <><ErrorNote>{error}</ErrorNote><button type="button" className="btn btn--outline btn--small" onClick={() => setAttempt(a => a+1)}>Refresh purchase marks</button></>}
    <WishList items={items} purchase={marked === null ? undefined : { marked: purchased, busy, toggle: item => void toggle(item) }}/>
    <div className="gift-purchase__bow" aria-hidden="true"><span /><svg className="gift-purchase__sprig" viewBox="0 0 60 24" aria-hidden="true" fill="none" stroke="#2b5139" strokeWidth="1.6" strokeLinecap="round"><path d="M58 12C40 10 20 10 2 14"/><path d="M50 11l-6-7M42 11l-7-6M34 11l-8-5M26 11l-8-4M50 12l-5 7M42 12l-6 6M34 12l-7 5M26 12l-7 4"/><circle cx="46" cy="15" r="2.4" fill="#9b1c1f" stroke="none"/><circle cx="38" cy="9" r="2.2" fill="#9b1c1f" stroke="none"/></svg><Bow filled className="gift-purchase__bow-art" /><svg className="gift-purchase__sprig gift-purchase__sprig--flip" viewBox="0 0 60 24" aria-hidden="true" fill="none" stroke="#2b5139" strokeWidth="1.6" strokeLinecap="round"><path d="M58 12C40 10 20 10 2 14"/><path d="M50 11l-6-7M42 11l-7-6M34 11l-8-5M26 11l-8-4M50 12l-5 7M42 12l-6 6M34 12l-7 5M26 12l-7 4"/><circle cx="46" cy="15" r="2.4" fill="#9b1c1f" stroke="none"/><circle cx="38" cy="9" r="2.2" fill="#9b1c1f" stroke="none"/></svg><span /></div>
  </div>;
}

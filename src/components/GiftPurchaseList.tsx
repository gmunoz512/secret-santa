import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import type { WishItem } from "../lib/types";
import { WishList } from "./Wishlist";
import { ErrorNote } from "./ui";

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
  return <div className="section-stack">
    <p className="muted small">Mark the gifts you've purchased. Only you can see the marks, even on another device using your private link.</p>
    {marked !== null && <p role="status" className="muted small"><strong>{items.filter(i => purchased.has(i.id)).length} / {items.length}</strong> purchased</p>}
    {error && <><ErrorNote>{error}</ErrorNote><button type="button" className="btn btn--outline btn--small" onClick={() => setAttempt(a => a+1)}>Refresh purchase marks</button></>}
    <WishList items={items} purchase={marked === null ? undefined : { marked: purchased, busy, toggle: item => void toggle(item) }}/>
  </div>;
}

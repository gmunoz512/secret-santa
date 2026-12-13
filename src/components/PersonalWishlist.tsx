import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { useGroups } from "../lib/groups";
import { wishSignature } from "../lib/personal";
import { OpenLink } from "./OpenLink";
import { unsharedItems } from "../lib/wishTarget";
import { deleteMyPersonal, saveMyPersonal, usePersonalList, refreshPersonalCloud, importLegacyPersonal } from "../lib/cloudPersonal";
import { WishlistEditor } from "./Wishlist";
import { Sheet } from "./flow";
import { Icon } from "./Icon";
import { toast } from "./Toast";
import { ErrorNote } from "./ui";

export function PersonalWishlist({ adding, setAdding, onShowExchange }: { adding: boolean; setAdding: (v: boolean) => void; onShowExchange?: (token: string) => void }) {
  const { items, account, legacy, phase, error: syncError } = usePersonalList();
  const [importing, setImporting] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [sort, setSort] = useState<"saved" | "name">("saved");
  const displayed = sort === "name" ? [...items].sort((a,b) => a.title.localeCompare(b.title)) : [...items].reverse();
  useEffect(() => {
    if (!account) return;
    const refresh = () => { void refreshPersonalCloud(true); };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [account]);
  const { groups, reload } = useGroups();
  const lists = (groups ?? []).filter((g) => g.view?.me.takes_part);
  const [copying, setCopying] = useState(false);
  const [picked, setPicked] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const target = lists.find((g) => g.saved.token === picked);
  const existing = new Set(target?.view?.my_wishlist.map(wishSignature));
  const eligible = items.filter((w) => !existing.has(wishSignature(w)));
  // Items people saved here (often by mistake) that their Santa can't see on their first exchange.
  const firstList = lists[0];
  const unshared = firstList?.view ? unsharedItems(items, firstList.view.my_wishlist) : [];
  const [sharing, setSharing] = useState(false);
  const shareUnshared = async () => {
    if (!firstList || sharing) return;
    setSharing(true); setError("");
    let count = 0;
    try {
      for (const w of unshared) {
        await api.saveWish(firstList.saved.token, { title: w.title, url: w.url ?? "", price: w.price ?? "", notes: w.notes ?? "", image_url: w.image_url });
        count++;
      }
      await reload();
      toast(`Shared ${count} item${count === 1 ? "" : "s"} with your Santa`);
    } catch {
      await reload().catch(() => {});
      setError(`Shared ${count} of ${unshared.length}. Check your connection and tap again for the rest.`);
    } finally { setSharing(false); }
  };
  const copy = async () => {
    if (!target || lock.current) return;
    lock.current = true;
    setBusy(true); setError("");
    let count = 0;
    try {
      for (const w of eligible.filter((w) => selected.includes(w.id))) {
        await api.saveWish(target.saved.token, { title: w.title, url: w.url ?? "", price: w.price ?? "", notes: w.notes ?? "", image_url: w.image_url });
        count++;
      }
      await reload();
      setCopying(false);
      toast(count ? `Copied ${count} item${count === 1 ? "" : "s"}` : "Nothing to copy");
    } catch {
      await reload();
      setError(`Copied ${count} item(s). Couldn't finish copying; check the exchange list before retrying.`);
    } finally { lock.current = false; setBusy(false); }
  };
  return (
    <div className="section-stack personal-list">
      <header className="personal-list__header"><div className="personal-list__title"><h2 className="subhead">My Personal Wishlist</h2><span className="personal-list__status" role="status"><Icon name={account && phase === "ready" ? "check" : "heart"} size={15} />{account ? phase === "ready" ? "Synced across devices" : phase === "error" ? "Sync unavailable" : "Syncing…" : "Private · on this device"}</span></div>
      <p className="muted">{account ? "Your private list syncs across devices when signed in." : "Your private list stays in this browser. Sign in to use a separate synced list."} {lists.length ? "New items go to your exchange list by default, so your Santa sees them. Choose Personal only in the add form to keep an item private." : "Nothing is shared until you copy it into an exchange."}</p></header>
      {lists.length > 0 ? (
        <div className="empty-card personal-list__private" role="note">
          <p><strong>Your Secret Santa can't see this list.</strong> Only items on your {lists.length === 1 ? <strong>{firstList!.view!.exchange.name}</strong> : "exchange"} list reach your Santa.</p>
          {unshared.length > 0 && <button type="button" className="btn btn--red btn--pill" disabled={sharing} onClick={() => void shareUnshared()}><Icon name="copy" size={18} /> {sharing ? "Sharing…" : `Share ${unshared.length} ${unshared.length === 1 ? "item" : "items"} with your Santa`}</button>}
          <ErrorNote>{error}</ErrorNote>
          {onShowExchange && firstList && <button type="button" className="btn btn--outline btn--pill" aria-label={`Open exchange list: ${firstList.view!.exchange.name}`} onClick={() => onShowExchange(firstList.saved.token)}>Open exchange list</button>}
        </div>
      ) : !account && (
        <div className="empty-card personal-list__private" role="note">
          <p><strong>Adding for a Secret Santa?</strong> This list is private and your Santa can't see it. Open your exchange here, then your items can go on the list your Santa sees.</p>
          {reopening
            ? <OpenLink id="wishlist-open-link" label="Paste your private or invite link" autoFocus />
            : <button type="button" className="btn btn--red btn--pill" onClick={() => setReopening(true)}>Open my exchange</button>}
        </div>
      )}
      {account && phase === "loading" && <p className="muted" role="status">Syncing your wishlist…</p>}
      {account && phase === "error" && <div className="section-stack"><ErrorNote>{syncError}</ErrorNote><button type="button" className="btn btn--outline btn--small" onClick={() => void refreshPersonalCloud(true)}>Refresh wishlist</button></div>}
      {account && legacy.length > 0 && <button type="button" className="btn btn--outline btn--pill" disabled={importing || phase !== "ready"} onClick={async () => { setImporting(true); try { await importLegacyPersonal(); toast("Saved items imported"); } catch (e) { toast((e as Error).message); } finally { setImporting(false); } }}>{importing ? "Importing…" : "Import items saved in this browser"}</button>}
      <div className="personal-list__toolbar"><span className="muted">{items.length} {items.length === 1 ? "item" : "items"}</span><label className="personal-list__sort"><span>Sort by</span><select className="ffield__input" aria-label="Sort wishlist" value={sort} onChange={e => setSort(e.target.value === "name" ? "name" : "saved")}><option value="saved">Recently added</option><option value="name">Name A–Z</option></select></label></div>
      <WishlistEditor items={displayed} adding={adding} setAdding={setAdding} personalSave={saveMyPersonal} personalDelete={deleteMyPersonal} exchangeTarget={firstList?.view ? { token: firstList.saved.token, name: firstList.view.exchange.name } : undefined} onChange={async () => { await reload(); }} />
      {items.length > 0 && <button className="btn btn--green btn--pill" disabled={!lists.length} onClick={() => { setPicked(lists[0]?.saved.token ?? ""); setSelected([]); setError(""); setCopying(true); }}><Icon name="copy" /> Copy items to an exchange</button>}
      {items.length > 0 && !lists.length && <p className="muted small">Join or create an exchange to share selected items with your Santa.</p>}
      <Sheet open={copying} onClose={() => { if (!busy) setCopying(false); }} title="Copy to an exchange">
        <div className="form-stack">
          <label className="ffield"><span className="ffield__label">Exchange</span><select className="ffield__input" value={target?.saved.token ?? ""} disabled={busy} onChange={(e) => { setPicked(e.target.value); setSelected([]); setError(""); }}>{!target && <option value="">Choose an exchange</option>}{lists.map(g => <option key={g.saved.token} value={g.saved.token}>{g.view!.exchange.name}</option>)}</select></label>
          <p className="muted">Choose what to share. Items already on this exchange list are skipped.</p>
          {items.map(w => <label key={w.id} className="check"><input type="checkbox" disabled={busy || existing.has(wishSignature(w))} checked={selected.includes(w.id) && !existing.has(wishSignature(w))} onChange={e => setSelected(old => e.target.checked ? [...old,w.id] : old.filter(id => id !== w.id))}/><span>{w.title}{existing.has(wishSignature(w)) ? " · Already on list" : ""}</span></label>)}
          <ErrorNote>{error}</ErrorNote>
          <button type="button" className="btn btn--red btn--pill btn--block" disabled={busy || !target || !eligible.some(w => selected.includes(w.id))} onClick={() => void copy()}>{busy ? "Copying…" : "Copy selected items"}</button>
        </div>
      </Sheet>
    </div>
  );
}

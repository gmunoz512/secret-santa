import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { useGroups } from "../lib/groups";
import { wishSignature } from "../lib/personal";
import { deleteMyPersonal, saveMyPersonal, usePersonalList, refreshPersonalCloud, importLegacyPersonal } from "../lib/cloudPersonal";
import { WishlistEditor } from "./Wishlist";
import { Sheet } from "./flow";
import { Icon } from "./Icon";
import { toast } from "./Toast";
import { ErrorNote } from "./ui";

export function PersonalWishlist({ adding, setAdding }: { adding: boolean; setAdding: (v: boolean) => void }) {
  const { items, account, legacy, phase, error: syncError } = usePersonalList();
  const [importing, setImporting] = useState(false);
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
    <div className="section-stack">
      <p className="muted">{account ? "Your private list syncs across devices when signed in." : "Your private list stays in this browser. Sign in to use a separate synced list."} Nothing is shared until you copy it into an exchange.</p>
      {account && phase === "loading" && <p className="muted" role="status">Syncing your wishlist…</p>}
      {account && phase === "error" && <div className="section-stack"><ErrorNote>{syncError}</ErrorNote><button type="button" className="btn btn--outline btn--small" onClick={() => void refreshPersonalCloud(true)}>Refresh wishlist</button></div>}
      {account && legacy.length > 0 && <button type="button" className="btn btn--outline btn--pill" disabled={importing || phase !== "ready"} onClick={async () => { setImporting(true); try { await importLegacyPersonal(); toast("Saved items imported"); } catch (e) { toast((e as Error).message); } finally { setImporting(false); } }}>{importing ? "Importing…" : "Import items saved in this browser"}</button>}
      <WishlistEditor items={items} adding={adding} setAdding={setAdding} personalSave={saveMyPersonal} personalDelete={deleteMyPersonal} onChange={async () => {}} />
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

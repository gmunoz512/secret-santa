import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { Icon } from "./Icon";
import { ErrorNote } from "./ui";
import { copyText, toast } from "./Toast";

type Address = { address: string; expires_at: string };
const expiry = (a: Address) => new Date(a.expires_at).toLocaleDateString();
type Props = { token: string; drawnAt: string };

export function MyShippingAddress({ token, drawnAt }: Props) {
  const [saved,setSaved] = useState<Address | null | undefined>(undefined);
  const [address,setAddress] = useState("");
  const [consent,setConsent] = useState(false);
  const [editing,setEditing] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [attempt,setAttempt] = useState(0);
  const lock = useRef(false);
  useEffect(() => {
    let active=true;
    void api.myShippingAddress(token,drawnAt).then(v=>{ if(active){setSaved(v);setError("");} }).catch(e=>{ if(active)setError((e as Error).message); });
    return ()=>{active=false;};
  },[token,drawnAt,attempt]);
  const save=async (value:string|null)=>{
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");
    try {
      setSaved(await api.setMyShippingAddress(token,drawnAt,value));
      setAddress("");setConsent(false);setEditing(false);
      toast(value===null?"Shipping address removed":"Shipping address shared with your Santa");
    } catch(e){setError((e as Error).message);}
    finally{lock.current=false;setBusy(false);}
  };
  return <section className="panel section-stack">
    <h3 className="subhead"><Icon name="gift" size={18}/> Shipping address (optional)</h3>
    <p className="muted small">Share a mailing address only if you want your assigned Santa to ship a gift. Other participants and the organizer cannot see it unless they are your assigned Santa. It expires after 30 days or a draw reset; you can remove it sooner.</p>
    {saved===undefined && !error && <p role="status" className="muted">Loading address settings…</p>}
    {saved===undefined && error && <button type="button" className="btn btn--outline btn--pill" onClick={()=>setAttempt(a=>a+1)}>Try again</button>}
    {saved && !editing && <><p className="shipping-address__text">{saved.address}</p><p className="muted small">Shared until {expiry(saved)}.</p></>}
    {saved!==undefined && !editing && <div className="section-stack"><button type="button" className="btn btn--outline btn--pill" disabled={busy} onClick={()=>{setAddress(saved?.address??"");setConsent(false);setEditing(true);}}>{saved?"Edit or renew address":"Share a shipping address"}</button>
      {saved && <button type="button" className="btn btn--quiet btn--danger" disabled={busy} onClick={()=>{if(confirm("Stop sharing this mailing address? Your Santa may already have copied it."))void save(null);}}>Remove address</button>}</div>}
    {editing && <div className="form-stack">
      <label className="ffield"><span className="ffield__label">Mailing address</span><textarea className="ffield__input" rows={5} maxLength={500} value={address} onChange={e=>setAddress(e.target.value)} placeholder="Recipient name&#10;Street and apartment&#10;City, region, postal code&#10;Country" autoComplete="off"/></label>
      <p className="muted small">Use an address you are comfortable sharing. A pickup point or P.O. box is fine. Do not include payment details or passwords.</p>
      <label className="check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>I agree to share this address with my current Secret Santa. Removing it cannot erase a copy they already made.</span></label>
      <button type="button" className="btn btn--green btn--pill" disabled={busy||!consent||address.trim().length<5} onClick={()=>void save(address)}>{busy?"Saving…":"Share address"}</button>
      <button type="button" className="btn btn--quiet" disabled={busy} onClick={()=>{setEditing(false);setAddress("");setConsent(false);setError("");}}>Cancel</button>
    </div>}
    <ErrorNote>{error}</ErrorNote>
  </section>;
}

export function RecipientShippingAddress({ token, drawnAt }: Props) {
  const [address,setAddress]=useState<Address|null|undefined>(undefined);
  const [open,setOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const request=useRef(0);
  useEffect(()=>{
    const hide=()=>{request.current++;setAddress(undefined);setOpen(false);setBusy(false);};
    window.addEventListener("blur",hide);
    return ()=>{request.current++;window.removeEventListener("blur",hide);};
  },[]);
  const show=async()=>{
    const n=++request.current;setOpen(true);setBusy(true);setError("");setAddress(undefined);
    try {const value=await api.recipientShippingAddress(token,drawnAt);if(n===request.current)setAddress(value);}
    catch(e){if(n===request.current)setError((e as Error).message);}
    finally{if(n===request.current)setBusy(false);}
  };
  return <section className="panel section-stack">
    <h3 className="subhead"><Icon name="gift" size={18}/> Shipping a gift?</h3>
    <p className="muted small">If your recipient chose to share an address, only you can open it for this match.</p>
    {!open ? <button type="button" className="btn btn--outline btn--pill" onClick={()=>void show()}>Check shipping address</button> : <>
      {busy && <p role="status" className="muted">Checking…</p>}
      {address===null && <p className="muted">No shipping address has been shared.</p>}
      {address && <><p className="shipping-address__text">{address.address}</p><p className="muted small">For this gift only. Shared until {expiry(address)}.</p><button type="button" className="btn btn--green btn--pill" onClick={()=>copyText(address.address,"Address copied")}>Copy address</button></>}
      <ErrorNote>{error}</ErrorNote>
      <button type="button" className="btn btn--quiet" onClick={()=>{request.current++;setOpen(false);setBusy(false);setAddress(undefined);setError("");}}>Hide address</button>
    </>}
  </section>;
}

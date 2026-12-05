import { useEffect, useMemo, useRef, useState } from "react";
import { api, type OrganizerDeliveryRow } from "../lib/api";
import type { Person } from "../lib/types";
import { ErrorNote } from "./ui";

type Props = { token: string; participants: Person[]; sending: { email: boolean; sms: boolean } | null; onSaved: () => Promise<void>; onSelect: (id:string)=>void };
const labels = { no_contact:"No contact",not_sent:"Not sent",queued:"Queued",sending:"Sending",sent:"Provider accepted",failed:"Failed",dry_run:"Not sent — provider unavailable" } as const;
function needsAction(row:OrganizerDeliveryRow) { return ["not_sent","failed","dry_run"].includes(row.status); }

export function OrganizerDelivery({token,participants,sending,onSaved,onSelect}:Props) {
 const retryLock=useRef(false);
 const names=useMemo(()=>new Map(participants.map(p=>[p.id,p.name])),[participants]);
 const [rows,setRows]=useState<OrganizerDeliveryRow[]|null>(null);
 const [revision,setRevision]=useState(0);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [retryError,setRetryError]=useState("");
 const [note,setNote]=useState("");
 const [confirmRetry,setConfirmRetry]=useState(false);
 const [filter,setFilter]=useState<"all"|"attention">("attention");
 useEffect(()=>{
  let current=true;
  api.organizerDeliverySummary(token).then(r=>{if(current){setRows(r);setError("");}},e=>{if(current){setRows(null);setError((e as Error).message);}});
  return ()=>{current=false;};
 },[token,revision,participants]);
 const available=(["email","sms"] as const).filter(c=>sending?.[c]===true);
 const ready=rows?.filter(r=>needsAction(r)&&r.channel&&available.includes(r.channel)).length??0;
 const count=(statuses:OrganizerDeliveryRow["status"][])=>rows?.filter(r=>statuses.includes(r.status)).length??0;
 const retry=async()=>{
  if(!confirmRetry||retryLock.current||!ready)return;
  retryLock.current=true;
  setBusy(true);setRetryError("");setNote("");
  try {const result=await api.retryUnsentLinks(token,available);setNote(`${result.queued} queued · ${result.skipped} already sent or sending · ${result.throttled} rate limited. Provider acceptance is not inbox delivery.`);await onSaved();}
  catch(e){setRetryError((e as Error).message);}
  finally{retryLock.current=false;setBusy(false);setConfirmRetry(false);setRevision(v=>v+1);}
 };
 return <section className="panel form-stack delivery-overview" aria-label="Link delivery overview">
  <div className="delivery-overview__head"><h3 className="subhead">Link delivery</h3><button className="link-button" type="button" disabled={busy} onClick={()=>{setRevision(v=>v+1);setConfirmRetry(false);}}>Refresh delivery status</button></div>
  <p className="muted small">Current invite or match links only. Accepted by the provider does not mean opened or delivered to the inbox.</p>
  {rows ? <>
   <div className="delivery-overview__counts">
    {[[count(["sent"]),"Accepted"],[count(["queued","sending"]),"Pending"],[count(["not_sent","failed","dry_run"]),"Needs retry"],[count(["no_contact"]),"No contact"]].map(([n,label])=><div key={label}><strong>{n}</strong><small>{label}</small></div>)}
   </div>
   <div className="seg" role="group" aria-label="Filter link deliveries"><button type="button" className="seg__tab" aria-pressed={filter==="attention"} onClick={()=>setFilter("attention")}>Needs attention</button><button type="button" className="seg__tab" aria-pressed={filter==="all"} onClick={()=>setFilter("all")}>Everyone</button></div>
   <ul className="delivery-overview__rows">{rows.filter(r=>filter==="all"||needsAction(r)||r.status==="no_contact").map(r=><li key={r.id}><button className="link-button" type="button" onClick={()=>onSelect(r.id)}>{names.get(r.id)??"Participant"}</button><span>{labels[r.status]}</span></li>)}</ul>
   {filter==="attention"&&!rows.some(r=>needsAction(r)||r.status==="no_contact")&&<p className="muted small">No links currently need attention.</p>}
   <button type="button" className="btn btn--green btn--pill btn--block" disabled={busy||!ready} onClick={()=>setConfirmRetry(true)}>Retry unsent links ({ready})</button>
   {confirmRetry&&<div className="form-stack"><p>Queue only unsent or failed current links on configured channels? Already accepted or pending links are skipped. No names will be redrawn.</p><div className="row"><button className="btn btn--green btn--pill" type="button" disabled={busy||!ready} onClick={retry}>{busy?"Queueing…":"Confirm retry"}</button><button className="btn btn--outline btn--pill" type="button" disabled={busy} onClick={()=>setConfirmRetry(false)}>Cancel</button></div></div>}
  </>:!error&&<p className="muted">Checking current link deliveries…</p>}
  {note&&<p role="status" className="muted small">{note}</p>}<ErrorNote>{error || retryError}</ErrorNote>
 </section>;
}

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { familyProfileRpc, signedInAccountId, subscribeToSession } from "../auth/session";
import { safeHref } from "../lib/format";
import { wishSignature, type WishDraft } from "../lib/personal";
import type { WishItem } from "../lib/types";
import { WishlistEditor } from "./Wishlist";
import { Sheet } from "./flow";
import { Icon } from "./Icon";
import { ErrorNote } from "./ui";
import { toast } from "./Toast";

type Profile = {id:string;name:string;revision:string;items:WishItem[]};

export function FamilyProfiles() {
  const owner = useSyncExternalStore(subscribeToSession,signedInAccountId);
  return owner ? <FamilyWorkspace key={owner} owner={owner}/> : null;
}
function FamilyWorkspace({owner}:{owner:string}) {
  const [open,setOpen]=useState(false);
  const [profiles,setProfiles]=useState<Profile[]|null>(null);
  const [selected,setSelected]=useState("");
  const [editing,setEditing]=useState(false);
  const [profileDraft,setProfileDraft]=useState<Profile|null>(null);
  const [name,setName]=useState("");
  const [consent,setConsent]=useState(false);
  const [adding,setAdding]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const lock=useRef(false);
  const request=useRef(0);
  const alive=useRef(false);
  const current=profiles?.find(p=>p.id===selected);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;request.current++;};},[]);
  const active=()=>alive.current&&signedInAccountId()===owner;
  const refresh=async()=>{
    const n=++request.current;setBusy(true);setError("");
    try {
      const result=await familyProfileRpc<Profile[]>(owner,"my_family_profiles");
      if(!Array.isArray(result))throw new Error("Could not load family profiles.");
      if(active()&&n===request.current){setProfiles(result);setSelected(id=>result.some(p=>p.id===id)?id:result[0]?.id??"");}
    }catch(e){if(active()&&n===request.current)setError((e as Error).message);}
    finally{if(active()&&n===request.current)setBusy(false);}
  };
  const save=async(profile:Profile|{id:string;revision:null;name:string;items:WishItem[]},nextName:string,items:WishItem[])=>{
    if(lock.current)throw new Error("A family profile change is already saving.");
    lock.current=true;request.current++;setBusy(true);setError("");
    try{
      const value=await familyProfileRpc<Profile>(owner,"save_family_profile",{p_id:profile.id,p_revision:profile.revision,p_name:nextName,p_items:items});
      if(!active())throw new Error("Your account changed.");
      setProfiles(old=>[...(old??[]).filter(p=>p.id!==value.id),value].sort((a,b)=>a.name.localeCompare(b.name)));
      setSelected(value.id);
    }finally{lock.current=false;if(active())setBusy(false);}
  };
  const start=(profile:Profile|null)=>{
    setProfileDraft(profile);setName(profile?.name??"");setConsent(false);setError("");setEditing(true);
  };
  const saveProfile=async()=>{
    if(!name.trim()||(!profileDraft&&!consent))return;
    try{
      const profile=profileDraft??{id:crypto.randomUUID(),revision:null,name:"",items:[]};
      await save(profile,name.trim(),profile.items);
      if(active()){setEditing(false);setName("");toast("Family profile saved");}
    }catch(e){if(active())setError((e as Error).message);}
  };
  const remove=async(profile:Profile)=>{
    if(lock.current||!confirm(`Delete ${profile.name}'s private profile and wishlist? This does not change any exchange.`))return;
    lock.current=true;request.current++;setBusy(true);setError("");
    try{
      await familyProfileRpc(owner,"delete_family_profile",{p_id:profile.id,p_revision:profile.revision});
      if(active()){setProfiles(old=>(old??[]).filter(p=>p.id!==profile.id));setSelected((profiles??[]).find(p=>p.id!==profile.id)?.id??"");toast("Family profile removed");}
    }catch(e){if(active())setError((e as Error).message);}
    finally{lock.current=false;if(active())setBusy(false);}
  };
  const saveWish=async(profile:Profile,draft:WishDraft)=>{
    const title=draft.title.trim();
    const url=draft.url.trim()?safeHref(draft.url.trim()):null;
    if(!title||title.length>120||draft.url.trim()&&(!url||url.length>500))throw new Error("Enter an item name and an optional valid link.");
    if(draft.id&&!profile.items.some(i=>i.id===draft.id))throw new Error("This item no longer exists.");
    if(!draft.id&&profile.items.length>=30)throw new Error("Each family wishlist supports up to 30 items.");
    const item:WishItem={id:draft.id??crypto.randomUUID(),title,url,price:draft.price.trim().slice(0,30)||null,notes:draft.notes.trim().slice(0,300)||null,image_url:draft.image_url?.startsWith("https://")&&draft.image_url.length<=800?draft.image_url:null};
    if(profile.items.some(i=>i.id!==item.id&&wishSignature(i)===wishSignature(item)))throw new Error("That item is already on this list.");
    await save(profile,profile.name,draft.id?profile.items.map(i=>i.id===item.id?item:i):[...profile.items,item]);
  };
  return <section className="panel section-stack">
    <div className="section-bar"><div><h3 className="subhead"><Icon name="users" size={18}/> Family profiles</h3><p className="muted small">Keep separate private gift wishlists for your household.</p></div><button type="button" className="round-btn" aria-expanded={open} aria-label={open?"Close family profiles":"Open family profiles"} onClick={()=>{setOpen(!open);if(!open&&!profiles)void refresh();}}><Icon name={open?"close":"plus"} size={18}/></button></div>
    {open&&<>
      <p className="muted small">Profiles are private to your verified account. They do not sign in as anyone, join exchanges, or give you access to another person's match or messages.</p>
      <div className="row"><button type="button" className="btn btn--green btn--pill" disabled={busy||profiles===null||profiles.length>=12} onClick={()=>start(null)}><Icon name="plus" size={18}/> Add profile</button><button type="button" className="btn btn--outline btn--pill" disabled={busy} onClick={()=>void refresh()}>Refresh</button></div>
      {profiles===null&&busy&&<p className="muted" role="status">Loading family profiles…</p>}
      {profiles?.length===0&&<p className="muted">No family profiles yet.</p>}
      {profiles&&profiles.length>0&&<label className="ffield"><span className="ffield__label">Family wishlist</span><select className="ffield__input" value={selected} disabled={busy} onChange={e=>{setSelected(e.target.value);setAdding(false);}}>{profiles.map(p=><option key={p.id} value={p.id}>{p.name} · {p.items.length} items</option>)}</select></label>}
      {current&&<div className="section-stack">
        <div className="section-bar"><h3 className="subhead">{current.name}'s wishlist</h3><button type="button" className="round-btn" aria-label="Add family wishlist item" disabled={busy||current.items.length>=30} onClick={()=>setAdding(true)}><Icon name="plus" size={18}/></button></div>
        <WishlistEditor key={current.id} items={current.items} adding={adding} setAdding={setAdding} personalSave={draft=>saveWish(current,draft)} personalDelete={id=>save(current,current.name,current.items.filter(i=>i.id!==id))} onChange={async()=>{}}/>
        <div className="row"><button type="button" className="btn btn--outline btn--small" disabled={busy} onClick={()=>start(current)}>Rename profile</button><button type="button" className="btn btn--quiet btn--danger" disabled={busy} onClick={()=>void remove(current)}>Delete profile</button></div>
      </div>}
      {!editing&&<ErrorNote>{error}</ErrorNote>}
    </>}
    <Sheet open={editing} onClose={()=>{if(!busy){setEditing(false);setError("");}}} title={profileDraft?"Rename family profile":"Create family profile"}>
      <div className="form-stack">
        <label className="ffield"><span className="ffield__label">Name or nickname</span><input className="ffield__input" value={name} maxLength={60} onChange={e=>setName(e.target.value)} placeholder="Nickname"/></label>
        {!profileDraft&&<label className="check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>I have permission to keep this private gift list. I will not enter sensitive information.</span></label>}
        <ErrorNote>{error}</ErrorNote><button type="button" className="btn btn--green btn--pill btn--block" disabled={busy||!name.trim()||(!profileDraft&&!consent)} onClick={()=>void saveProfile()}>{busy?"Saving…":"Save profile"}</button>
      </div>
    </Sheet>
  </section>;
}

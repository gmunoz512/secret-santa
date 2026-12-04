import { useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Bow } from "./Art";
import { Icon } from "./Icon";
import { Link } from "../lib/router";

type Props = { exchange: string; name: string; token: string; portrait: ReactNode; ready: boolean; opening: boolean; previewReady: boolean; onPeek: () => void; onOpen: () => void };

/** The exact approved gift crop, not an illustration. The jagged mask peels
 * across it as the user drags. The glowing edge is drawn independently. */
function Wrapping({progress}: {progress:number}) {
  const id=useId();
  const edge=390-progress*510;
  const points=Array.from({length:19},(_,i)=>[edge-i*6+(i%2?7:-6),i*23]);
  const line=points.map((p,i)=>(i?"L":"M")+p[0]+" "+p[1]).join(" ");
  const cut=line+" L 410 414 L 410 0 Z";
  return <svg className="unwrap__art" viewBox="0 0 338 414" aria-hidden="true" focusable="false">
    <defs>
      <mask id={id+"tear"} maskUnits="userSpaceOnUse" x="0" y="0" width="338" height="414"><rect width="338" height="414" fill="white"/>{progress>0&&<path d={cut} fill="black"/>}</mask>
      <filter id={id+"glow"} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"/></filter>
    </defs>
    <image href="/img/unwrap-gift.webp" width="338" height="414" mask={"url(#"+id+"tear)"}/>
    {progress>0 && <g fill="none"><path d={line} stroke="#ffb444" strokeWidth="13" filter={"url(#"+id+"glow)"}/><path d={line} stroke="#ffe4a7" strokeWidth="3"/><path d={line} stroke="#fff8d8" strokeWidth="1.2"/>
      {points.map(([x,y],i)=><circle key={i} cx={x+(i%3-1)*10} cy={y} r={i%3===0?2.8:1.4} fill="#ffd98e" stroke="none"/>)}</g>}
  </svg>;
}

export function MatchUnwrap({exchange,name,token,portrait,ready,opening,previewReady,onPeek,onOpen}:Props) {
  const [started,setStarted]=useState(false);
  const [progress,setProgress]=useState(0);
  const last=useRef<{x:number;y:number}|null>(null);
  const amount=useRef(0);
  const done=useRef(false);
  const peeked=useRef(false);
  const finish=()=>{ if(done.current || opening || ready)return;done.current=true;setProgress(1);onOpen(); };
  const drag=(e:PointerEvent<HTMLDivElement>)=>{
    if(!started || done.current || opening || ready)return;
    const box=e.currentTarget.getBoundingClientRect();
    if(!box.width || !box.height)return;
    const point={x:e.clientX/box.width,y:e.clientY/box.height};
    if(last.current){amount.current+=Math.hypot(point.x-last.current.x,point.y-last.current.y);setProgress(Math.min(1,amount.current/.72));if(amount.current>=.30&&!peeked.current){peeked.current=true;onPeek();}if(amount.current>=.72)finish();}
    last.current=point;
  };
  const first=name.split(" ")[0];
  return <section className={"unwrap"+(ready?" unwrap--revealed":started?" unwrap--peeling":"")} aria-label="Secret Santa reveal">
    <div className="unwrap__landscape" aria-hidden="true"/>
    <header className="unwrap__nav"><Link href={"/p/"+token} aria-label="Back to exchange"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg></Link><Link className="unwrap__brand" href="/home">santacló.</Link><Link href="/exchanges" aria-label="My exchanges"><Icon name="gift" size={26}/></Link></header>
    {!ready && !started && <div className="unwrap__heading"><h3>Your Secret Santa Match</h3><p>You drew a name in<br/>{exchange}!</p></div>}
    {ready ? <div className="unwrap__result">
      <img className="unwrap__holly" src="/img/unwrap-holly.webp" alt=""/>
      <div className="tag__portrait unwrap__portrait">{portrait}</div>
      <h3 className="tag__name unwrap__name">{name}</h3>
      <div className="unwrap__divider"><Bow/></div>
      <p className="unwrap__line">You're buying for {first}!</p>
      <a className="unwrap__action" href="#recipient-wishlist"><Icon name="gift" size={21}/>View {first}'s Wishlist<Icon name="chevronRight" size={18}/></a>
      <Link className="unwrap__action" href={"/p/"+token+"/chat"}><Icon name="message" size={21}/>Message {first}<Icon name="chevronRight" size={18}/></Link>
    </div> : <>
      <div className={"unwrap__parcel "+(started?"is-started":"")} data-testid="match-scratch"
        onPointerDown={e=>{if(!started||!e.isPrimary||e.button!==0||done.current)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);last.current=null;drag(e);}}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))drag(e);}}
        onPointerUp={()=>{last.current=null;}} onPointerCancel={()=>{last.current=null;}} onLostPointerCapture={()=>{last.current=null;}}>
        <div className="unwrap__under" aria-hidden="true"><img className="unwrap__holly" src="/img/unwrap-holly.webp" alt=""/>{previewReady && started ? <><div className="unwrap__peek-portrait">{portrait}</div><span className="unwrap__peek-name">{name}</span></> : <><Icon name="sparkle" size={40}/><span>Your surprise awaits</span></>}</div>
        <Wrapping progress={progress}/>
      </div>
      {!started&&!opening ? <button type="button" className="unwrap__start" onClick={()=>setStarted(true)}><Icon name="gift" size={23}/>Unwrap My Match</button> : <p className="unwrap__instruction" role="status">{opening?"Opening your gift…":"‹  Drag to unwrap  ›"}</p>}
      <button className="unwrap__skip" type="button" disabled={opening} onClick={finish}>Reveal without dragging</button>
    </>}
  </section>;
}

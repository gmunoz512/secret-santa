import { useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Bow } from "./Art";
import { Icon } from "./Icon";
import { Link } from "../lib/router";

type Props = { exchange: string; name: string; token: string; portrait: ReactNode; ready: boolean; opening: boolean; previewReady: boolean; onPeek: () => void; onOpen: () => void };

// Ordinary HTML image with complementary CSS polygons instead of SVG image masking.
function tearPoints(progress:number) {
  const x=650-705*progress;
  return Array.from({length:25},(_,i)=>[x-i*12.6+(i===0||i===24?0:i%2?5:-5),i*414/24]);
}
function polygon(points:number[][],side:"left"|"right") {
  const coords=points.map(([x,y])=>`${(x/338*100).toFixed(3)}% ${(y/414*100).toFixed(3)}%`);
  return "polygon("+[side==="left"?"0% 0%":"100% 0%",...coords,side==="left"?"0% 100%":"100% 100%"].join(",")+")";
}
function TearGlow({points}:{points:number[][]}) {
  const line=points.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ");
  return <svg className="unwrap__tear" viewBox="0 0 338 414" aria-hidden="true" focusable="false">
    <path d={line} fill="none" stroke="#ffac2d" strokeWidth="12" opacity=".65" className="unwrap__tear-halo"/>
    <path d={line} fill="none" stroke="#ffd176" strokeWidth="5" strokeLinejoin="round"/>
    <path d={line} fill="none" stroke="#fff8ce" strokeWidth="2" strokeLinejoin="round"/>
    {points.filter((_,i)=>i%2===0).map(([x,y],i)=><g key={i} fill="#ffe9a7"><circle cx={x+(i%3-1)*12} cy={y-5} r={i%3===0?2.7:1.4}/><path d={`M${x+11} ${y-14} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z`} opacity={i%2?.55:.9}/></g>)}
  </svg>;
}
function CardFrame(){
  const id=useId();
  const shape="M55 4 H265 Q280 4 285 17 Q289 25 300 28 Q316 32 316 48 V432 Q316 448 300 452 Q289 455 285 463 Q280 476 265 476 H55 Q40 476 35 463 Q31 455 20 452 Q4 448 4 432 V48 Q4 32 20 28 Q31 25 35 17 Q40 4 55 4 Z";
  return <svg className="unwrap__frame" viewBox="0 0 320 480" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs><linearGradient id={id+"paper"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff5df"/><stop offset="1" stopColor="#f1dbb1"/></linearGradient></defs>
    <path d={shape} fill={"url(#"+id+"paper)"} stroke="#f8e7c7" strokeWidth="7"/>
    <path d={shape} fill="none" stroke="#b48a50" strokeWidth="1.6" transform="translate(8 8) scale(.95 .967)"/>
    <path d={shape} fill="none" stroke="#d1af74" strokeWidth=".7" transform="translate(12 12) scale(.925 .95)"/>
  </svg>;
}

export function MatchUnwrap({exchange,name,token,portrait,ready,opening,previewReady,onPeek,onOpen}:Props) {
  const [started,setStarted]=useState(false);
  const [progress,setProgress]=useState(0);
  const last=useRef<{x:number;y:number}|null>(null);
  const amount=useRef(0);
  const done=useRef(false);
  const peeked=useRef(false);
  const finish=()=>{ if(done.current || opening || ready)return;done.current=true;setStarted(true);setProgress(1);onOpen(); };
  const drag=(e:PointerEvent<HTMLDivElement>)=>{
    if(!started || done.current || opening || ready)return;
    const box=e.currentTarget.getBoundingClientRect();
    if(!box.width || !box.height)return;
    const point={x:e.clientX/box.width,y:e.clientY/box.height};
    if(last.current){
      amount.current+=Math.hypot(point.x-last.current.x,point.y-last.current.y);
      setProgress(Math.min(1,amount.current/.92));
      if(amount.current>=.30&&!peeked.current){peeked.current=true;onPeek();}
      if(amount.current>=.92)finish();
    }
    last.current=point;
  };
  const first=name.split(" ")[0];
  const points=tearPoints(progress);
  const tearing=progress>0&&progress<1;
  const paperClip=progress===0?"none":progress===1?"polygon(0 0,0 0,0 100%,0 100%)":polygon(points,"left");
  return <section className={"unwrap"+(ready?" unwrap--revealed":started||opening?" unwrap--peeling":"")} aria-label="Secret Santa reveal">
    <div className="unwrap__landscape" aria-hidden="true"/>
    <header className="unwrap__nav"><Link href={"/p/"+token} aria-label="Back to exchange"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg></Link><Link className="unwrap__brand" href="/home">santacló.</Link><Link href="/exchanges" aria-label="My exchanges"><Icon name="gift" size={26}/></Link></header>
    {!ready && !started && !opening && <div className="unwrap__heading"><h3>Your Secret Santa Match</h3><p>You drew a name in<br/>{exchange}!</p></div>}
    {ready ? <div className="unwrap__result">
      <CardFrame/>
      <img className="unwrap__holly" src="/img/unwrap-holly.webp" alt=""/>
      <div className="tag__portrait unwrap__portrait">{portrait}</div>
      <h3 className="tag__name unwrap__name">{name}</h3>
      <div className="unwrap__divider"><Bow/></div>
      <p className="unwrap__line">You're buying for {first}!</p>
      <a className="unwrap__action" href="#recipient-wishlist"><Icon name="gift" size={21}/>View {first}'s Wishlist<Icon name="chevronRight" size={18}/></a>
      <Link className="unwrap__action" href={"/p/"+token+"/chat"}><Icon name="message" size={21}/>Message {first}<Icon name="chevronRight" size={18}/></Link>
    </div> : <>
      <div className={"unwrap__parcel "+(started?"is-started":"")} data-testid="match-scratch" data-progress={progress.toFixed(3)}
        onPointerDown={e=>{if(!started||!e.isPrimary||e.button!==0||done.current)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);last.current=null;drag(e);}}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))drag(e);}}
        onPointerUp={()=>{last.current=null;}} onPointerCancel={()=>{last.current=null;}} onLostPointerCapture={()=>{last.current=null;}}>
        <div className="unwrap__under-layer" aria-hidden="true" style={{clipPath:progress===0?"polygon(100% 0,100% 0,100% 100%,100% 100%)":progress===1?"none":polygon(points,"right")}}>
          <div className="unwrap__under"><img className="unwrap__holly" src="/img/unwrap-holly.webp" alt=""/>{previewReady && (started||opening) ? <><div className="unwrap__peek-portrait">{portrait}</div><span className="unwrap__peek-name">{name}</span></> : <Icon name="sparkle" size={36}/>}</div>
        </div>
        <div className="unwrap__paper" style={{clipPath:paperClip}}><img className="unwrap__art" src="/img/unwrap-gift.webp" alt="" draggable={false}/></div>
        {tearing && <TearGlow points={points}/>}
        {started && progress===0 && !opening && <svg className="unwrap__gesture" viewBox="0 0 80 92" fill="none" aria-hidden="true"><circle cx="29" cy="21" r="17" stroke="#fff3ca" strokeWidth="2"/><circle cx="29" cy="21" r="10" stroke="#fff3ca" strokeWidth="2"/><path d="M23 52 V24 Q23 16 29 16 Q35 16 35 24 V42 L38 34 Q41 31 46 35 L49 40 Q56 34 61 43 Q69 41 71 51 L72 63 Q71 77 61 84 L44 88 Q37 86 31 79 L15 60 Q11 53 17 49 Q21 48 23 52Z" fill="#f7d8a9" stroke="#fff3d9" strokeWidth="2.6" strokeLinejoin="round"/></svg>}
      </div>
      {!started&&!opening ? <button type="button" className="unwrap__start" onClick={()=>setStarted(true)}><Icon name="gift" size={23}/>Unwrap My Match</button> : <p className="unwrap__instruction" role="status">{opening?"Opening your gift…":"‹  Drag to unwrap  ›"}</p>}
      <button className="unwrap__skip" type="button" disabled={opening} onClick={finish}>Reveal without dragging</button>
    </>}
  </section>;
}

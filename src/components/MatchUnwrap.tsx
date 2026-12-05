import { useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Bow } from "./Art";
import { Icon } from "./Icon";
import { Wordmark } from "./Shell";
import { Link } from "../lib/router";

type Props = { name: string; token: string; portrait: ReactNode; ready: boolean; opening: boolean; previewReady: boolean; onPeek: () => void; onOpen: () => void };

// Tear only the front face, not the bow, snow or background.
const TOP=90, BOTTOM=382, LEFT=24, RIGHT=326;
function tearPoints(progress:number,side:"left"|"right") {
  const sign=side==="left"?-1:1;
  const rough=[0,3,-2,5,-4,1,-6,3,0,-3,5,-2,2,-5,4,0,-3,3,-1,0,4,-3,1,-2,0];
  const spread=Math.min(1,progress*1.55)*136;
  return rough.map((j,i)=>{
    const t=i/(rough.length-1);
    const center=310-274*t+22*Math.sin(Math.PI*t);
    return [Math.max(LEFT,Math.min(RIGHT,center+sign*spread*(.42+.58*Math.sin(Math.PI*t))+j)),TOP+(BOTTOM-TOP)*t];
  });
}
function openingPolygon(left:number[][],right:number[][]) {
  return "polygon("+[...left,...right.slice().reverse()].map(([x,y])=>`${(x/338*100).toFixed(3)}% ${(y/414*100).toFixed(3)}%`).join(",")+")";
}
function TearGlow({points,side}:{points:number[][];side:"left"|"right"}) {
  const id=useId();
  const sign=side==="left"?-1:1;
  const edge=points.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ");
  // Back of the curled kraft paper, with a darker shadow underneath the fold.
  const folded=points.map(([x,y],i)=>[Math.max(LEFT,Math.min(RIGHT,x+sign*(7+11*Math.sin(i*.62)**2))),y]);
  const fold=edge+" "+folded.slice().reverse().map(([x,y])=>"L"+x+" "+y).join(" ")+" Z";
  const particles=Array.from({length:46},(_,i)=>{
    const j=(i*7)%points.length;
    const [x,y]=points[j];
    const d=5+(i*13)%20;
    return {x:x+sign*d,y:y+((i*17)%15)-7,r:i%9===0?2.2:i%3===0?1.25:.65};
  });
  return <svg className="unwrap__tear" viewBox="0 0 338 414" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+"fold"} x1={side==="left"?"0%":"100%"} y1="0" x2={side==="left"?"100%":"0%"} y2="35%"><stop stopColor="#8d5428"/><stop offset=".48" stopColor="#d5a46a"/><stop offset=".86" stopColor="#ffedc8"/><stop offset="1" stopColor="#fff9e8"/></linearGradient>
      <filter id={id+"soft"} x="-35%" y="-20%" width="170%" height="140%"><feGaussianBlur stdDeviation="2.8"/></filter>
    </defs>
    <path d={edge} fill="none" stroke="#512b0c" strokeWidth="13" opacity=".62" filter={"url(#"+id+"soft)"} transform={"translate("+(-sign*3)+" 4)"}/>
    <path d={fold} fill={"url(#"+id+"fold)"} stroke="#bd8a57" strokeWidth=".7"/>
    <path d={edge} fill="none" stroke="#ffb237" strokeWidth="6" opacity=".72" filter={"url(#"+id+"soft)"}/>
    <path d={edge} fill="none" stroke="#fff1c4" strokeWidth="1.65" strokeLinejoin="round"/>
    {particles.map(({x,y,r},i)=><circle key={i} cx={x} cy={y} r={r} fill={i%4===0?"#fffce0":"#ffc35b"} opacity={.35+(i%5)*.13}/>)}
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

export function MatchUnwrap({name,token,portrait,ready,opening,previewReady,onPeek,onOpen}:Props) {
  const [progress,setProgress]=useState(0);
  const last=useRef<{x:number;y:number}|null>(null);
  const amount=useRef(0);
  const done=useRef(false);
  const peeked=useRef(false);
  const finish=()=>{ if(done.current || opening || ready)return;done.current=true;setProgress(1);onOpen(); };
  const drag=(e:PointerEvent<HTMLDivElement>)=>{
    if(done.current || opening || ready)return;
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
  const left=tearPoints(progress,"left"),right=tearPoints(progress,"right");
  const tearing=progress>0&&progress<1;
  const gap=openingPolygon(left,right);
  return <section className={"unwrap"+(ready?" unwrap--revealed":" unwrap--peeling")} aria-label="Secret Santa reveal">
    <div className="unwrap__landscape" aria-hidden="true"/>
    <header className="unwrap__nav"><Link href={"/p/"+token} aria-label="Back to exchange"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg></Link><Link className="unwrap__brand" href="/home" aria-label="Santaclo home"><Wordmark floral={false}/></Link><Link href="/exchanges" aria-label="My exchanges"><Icon name="gift" size={26}/></Link></header>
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
      <div className="unwrap__parcel is-started" data-testid="match-scratch" data-progress={progress.toFixed(3)}
        onPointerDown={e=>{if(!e.isPrimary||e.button!==0||done.current||opening)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);last.current=null;drag(e);}}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))drag(e);}}
        onPointerUp={()=>{last.current=null;}} onPointerCancel={()=>{last.current=null;}} onLostPointerCapture={()=>{last.current=null;}}>
        <div className="unwrap__paper"><img className="unwrap__art" src="/img/unwrap-gift.webp" alt="" draggable={false}/></div>
        <div className="unwrap__under-layer" aria-hidden="true" style={{visibility:progress===0?"hidden":"visible",clipPath:gap}}>
          <div className="unwrap__under"><img className="unwrap__holly" src="/img/unwrap-holly.webp" alt=""/>{previewReady ? <><div className="unwrap__peek-portrait">{portrait}</div><span className="unwrap__peek-name">{name}</span></> : <Icon name="sparkle" size={36}/>}</div>
        </div>
        {tearing && <><TearGlow points={left} side="left"/><TearGlow points={right} side="right"/></>}
        {progress<.72 && !opening && <svg className="unwrap__gesture" viewBox="0 0 80 92" fill="none" aria-hidden="true"><circle cx="29" cy="21" r="17" stroke="#fff3ca" strokeWidth="2"/><circle cx="29" cy="21" r="10" stroke="#fff3ca" strokeWidth="2"/><path d="M23 52 V24 Q23 16 29 16 Q35 16 35 24 V42 L38 34 Q41 31 46 35 L49 40 Q56 34 61 43 Q69 41 71 51 L72 63 Q71 77 61 84 L44 88 Q37 86 31 79 L15 60 Q11 53 17 49 Q21 48 23 52Z" fill="#f7d8a9" stroke="#fff3d9" strokeWidth="2.6" strokeLinejoin="round"/></svg>}
      </div>
      <p className="unwrap__instruction" role="status">{opening?"Opening your gift…":"‹  Drag to unwrap  ›"}</p>
      <button className="unwrap__skip" type="button" disabled={opening} onClick={finish}>Reveal without dragging</button>
    </>}
  </section>;
}

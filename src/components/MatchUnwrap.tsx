import { useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Bow } from "./Art";
import { Icon } from "./Icon";
import { Link } from "../lib/router";

type Props = { exchange: string; name: string; token: string; portrait: ReactNode; ready: boolean; opening: boolean; onOpen: () => void };

function Wrapping({ progress }: { progress: number }) {
  const id = useId();
  const edge = 345 - progress * 560;
  return <svg className="unwrap__art" viewBox="0 0 320 360" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+"paper"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff0d1"/><stop offset=".48" stopColor="#e3c99d"/><stop offset="1" stopColor="#a8834f"/></linearGradient>
      <linearGradient id={id+"ribbon"} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#4b090e"/><stop offset=".22" stopColor="#8c1721"/><stop offset=".47" stopColor="#c04b4d"/><stop offset=".65" stopColor="#8f1922"/><stop offset="1" stopColor="#4e0b12"/></linearGradient>
      <linearGradient id={id+"bow"} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#c04b4d"/><stop offset=".52" stopColor="#911b25"/><stop offset="1" stopColor="#43080e"/></linearGradient>
      <pattern id={id+"pine"} width="66" height="72" patternUnits="userSpaceOnUse" patternTransform="rotate(-15)">
        <g fill="none" stroke="#34543a" strokeLinecap="round" strokeWidth="1.1"><path d="M9 53Q25 35 43 15M14 47 7 27M18 42 12 22M22 37 18 18M27 31 23 12M31 26 30 8M14 47 34 47M19 41 40 40M24 35 46 33M29 29 51 25M34 23 53 17"/><path d="M48 67 58 49M50 63 44 55M53 59 62 57M55 55 52 48" opacity=".75"/></g>
        <circle cx="5" cy="9" r="1.8" fill="#9e3233"/><circle cx="54" cy="37" r="1.5" fill="#a63f39"/>
      </pattern>
      <mask id={id+"tear"}><rect width="320" height="360" fill="white"/>
        {progress>0 && <path d={["M320 0 H",Math.max(0,edge)," L",edge+12," 30 L",edge-10," 64 L",edge+4," 98 L",edge-24," 130 L",edge-12," 164 L",edge-46," 202 L",edge-39," 236 L",edge-76," 272 L",edge-66," 310 L",edge-104," 360 H320Z"].join("")} fill="black"/>}
      </mask>
    </defs>
    <ellipse cx="160" cy="339" rx="134" ry="14" fill="#000" opacity=".22"/>
    <g mask={"url(#"+id+"tear)"}>
      <rect x="25" y="90" width="270" height="246" rx="13" fill={"url(#"+id+"paper)"} stroke="#f7e6c3"/>
      <rect x="25" y="90" width="270" height="246" rx="13" fill={"url(#"+id+"pine)"}/>
      <path d="M25 110 43 99 44 323 25 328Z M294 107 280 120 281 329 294 327Z" fill="#66431c" opacity=".14"/>
      <rect x="133" y="89" width="54" height="247" fill={"url(#"+id+"ribbon)"}/>
      <path d="M138 95V331M181 95V331" stroke="#e29285" strokeWidth="1" opacity=".5"/>
      <path d="M158 99C131 40 66 8 42 38 11 74 89 111 158 99Z M163 99C190 40 255 8 279 38 310 74 232 111 163 99Z" fill={"url(#"+id+"bow)"} stroke="#da7670" strokeWidth="1.4"/>
      <path d="M151 100C116 104 78 122 57 175L101 151 112 183C124 145 149 124 162 106Z M169 100C204 104 242 122 263 175L219 151 208 183C196 145 171 124 158 106Z" fill={"url(#"+id+"ribbon)"} stroke="#a74646"/>
      <path d="M155 89C121 53 70 30 51 49M165 89C199 53 250 30 269 49" fill="none" stroke="#eea49a" opacity=".5" strokeWidth="2"/>
      <rect x="144" y="80" width="32" height="36" rx="12" fill={"url(#"+id+"ribbon)"} stroke="#c25c5a"/>
      <path d="M179 104Q218 108 221 145" fill="none" stroke="#b38b47" strokeWidth="2"/>
      <g transform="translate(208 138) rotate(-19)"><path d="M0 15 16 0H56L69 15V77H0Z" fill="#fff0ce" stroke="#b9985b"/><circle cx="34" cy="9" r="3" fill="#7e653c"/><g fill="none" stroke="#aa793d" strokeWidth="2"><rect x="17" y="34" width="35" height="28" rx="1"/><rect x="14" y="29" width="41" height="8" rx="1"/><path d="M34 29V62M34 29C19 26 17 14 27 19L34 29C49 16 56 26 34 29Z"/></g></g>
    </g>
    {progress>0 && <g fill="#ffd88b">{Array.from({length:18},(_,i)=><circle key={i} cx={Math.max(4,Math.min(316,edge-i*5+(i%3)*12))} cy={16+i*19} r={i%3===0?2.8:1.3} opacity={.55+i%3*.2}/>)}</g>}
  </svg>;
}

export function MatchUnwrap({exchange,name,token,portrait,ready,opening,onOpen}:Props) {
  const [started,setStarted]=useState(false);
  const [progress,setProgress]=useState(0);
  const last=useRef<{x:number;y:number}|null>(null);
  const amount=useRef(0);
  const done=useRef(false);
  const finish=()=>{ if(done.current || opening || ready)return;done.current=true;setProgress(1);onOpen(); };
  const drag=(e:PointerEvent<HTMLDivElement>)=>{
    if(!started || done.current || opening || ready)return;
    const box=e.currentTarget.getBoundingClientRect();
    if(!box.width || !box.height)return;
    const point={x:e.clientX/box.width,y:e.clientY/box.height};
    if(last.current){amount.current+=Math.hypot(point.x-last.current.x,point.y-last.current.y);setProgress(Math.min(1,amount.current/.72));if(amount.current>=.72)finish();}
    last.current=point;
  };
  const first=name.split(" ")[0];
  return <section className="unwrap" aria-label="Secret Santa reveal">
    <div className="unwrap__landscape" aria-hidden="true"/>
    <div className="unwrap__heading"><h3>Your Secret Santa Match</h3><p>You drew a name in {exchange}!</p></div>
    {ready ? <div className="unwrap__result">
      <svg className="unwrap__holly" viewBox="0 0 160 40" aria-hidden="true"><g fill="#365c3a"><path d="M79 22Q35 -6 8 10 21 26 79 22M81 22Q125 -6 152 10 139 26 81 22M76 23Q35 21 28 36 52 39 76 23M84 23Q125 21 132 36 108 39 84 23"/></g><g fill="#a3222a"><circle cx="80" cy="17" r="5"/><circle cx="74" cy="24" r="5"/><circle cx="86" cy="24" r="5"/></g></svg>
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
        <div className="unwrap__under" aria-hidden="true"><Icon name="sparkle" size={40}/><span>Your surprise awaits</span></div>
        <Wrapping progress={progress}/>
      </div>
      {!started&&!opening ? <button type="button" className="unwrap__start" onClick={()=>setStarted(true)}><Icon name="gift" size={23}/>Unwrap My Match</button> : <p className="unwrap__instruction" role="status">{opening?"Opening your gift…":"‹  Drag to unwrap  ›"}</p>}
      <button className="unwrap__skip" type="button" disabled={opening} onClick={finish}>Reveal without dragging</button>
    </>}
  </section>;
}

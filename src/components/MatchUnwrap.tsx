import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { Wordmark } from "./Shell";
import { Link } from "../lib/router";
import { CONFIRMATION_ROSTERS } from "../lib/confirmationRosters";

type Props = { name: string; token: string; portrait: ReactNode; ready: boolean; opening: boolean; onOpen: () => void; onWishlist: () => void };

// Outline traced from the approved 737 x 1536 reference; no participant data
// is part of the artwork. All names, photos and controls are live HTML.
function CardFrame(){
  const id=useId();
  const shape="M110 14 H206 C254 14 278 3 322 3 C366 3 390 14 438 14 H531 C565 14 575 25 585 47 C591 60 601 66 614 72 C636 82 642 97 642 120 V876 C642 904 633 919 612 929 C597 937 589 942 583 956 C573 978 558 986 533 986 H111 C85 986 70 978 60 956 C53 942 45 936 30 929 C9 919 3 904 3 876 V120 C3 97 9 82 31 72 C44 66 54 60 60 47 C70 25 80 14 110 14 Z";
  return <svg className="unwrap__frame" viewBox="0 0 645 989" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+"paper"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff1d8"/><stop offset=".48" stopColor="#faead0"/><stop offset="1" stopColor="#f2dcb7"/></linearGradient>
      <clipPath id={id+"clip"}><path d={shape}/></clipPath>
      <filter id={id+"grain"} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="18" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
      <linearGradient id={id+"gold"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a87c3e"/><stop offset=".38" stopColor="#d6b47a"/><stop offset=".7" stopColor="#b48a49"/><stop offset="1" stopColor="#d6ab6b"/></linearGradient>
    </defs>
    <path d={shape} fill={"url(#"+id+"paper)"} stroke="#f8e7c9" strokeWidth="3"/>
    <g clipPath={"url(#"+id+"clip)"} opacity=".075"><rect width="645" height="989" filter={"url(#"+id+"grain)"}/></g>
    <path d={shape} fill="none" stroke={"url(#"+id+"gold)"} strokeWidth="1.75" transform="translate(12 12) scale(.963 .976)" vectorEffect="non-scaling-stroke"/>
  </svg>;
}
function ResultBow(){
  return <svg viewBox="0 0 120 64" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M57 30C44 14 19 2 8 15C-3 31 24 41 57 32M63 30C76 14 101 2 112 15C123 31 96 41 63 32M57 34C42 48 24 55 7 60M63 34C78 48 96 55 113 60"/><ellipse cx="60" cy="31" rx="4.8" ry="5.8"/>
  </svg>;
}
export function MatchUnwrap({name,token,portrait,ready,opening,onOpen,onWishlist}:Props) {
  const [pressed,setPressed]=useState(false);
  const done=useRef(false);
  const timer=useRef<number | null>(null);
  useEffect(()=>()=>{if(timer.current!==null)window.clearTimeout(timer.current);},[]);
  const finish=()=>{
    if(done.current||opening||ready)return;
    done.current=true;
    setPressed(true);
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)onOpen();
    else timer.current=window.setTimeout(onOpen,420);
  };
  const first=name.split(" ")[0];
  return <section className={"unwrap"+(ready?" unwrap--revealed":" unwrap--peeling")} aria-label="Secret Santa reveal">
    {ready && <div className="unwrap__landscape" aria-hidden="true"/>}
    <header className="unwrap__nav"><Link href={"/p/"+token} aria-label="Back to exchange"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg></Link><Link className="unwrap__brand" href="/home" aria-label="Santaclo home"><Wordmark floral={false}/></Link><Link href="/exchanges" aria-label="My exchanges"><Icon name="gift" size={26}/></Link></header>
    {ready && <div className="unwrap__santa-divider" aria-hidden="true"><img src={`/img/${CONFIRMATION_ROSTERS[0].art}`} alt="" width={144} height={132}/></div>}
    {ready ? <div className="unwrap__result">
      <CardFrame/>
      <img className="unwrap__holly unwrap__result-holly" src="/img/result-approved-holly.webp" alt=""/>
      <div className="tag__portrait unwrap__portrait">{portrait}</div>
      <h3 className="tag__name unwrap__name">{name}</h3>
      <div className="unwrap__divider"><ResultBow/></div>
      <p className="unwrap__line">You're buying for {first}!</p>
      <button type="button" className="unwrap__action" onClick={onWishlist} aria-haspopup="dialog"><Icon name="gift" size={26}/><span>View {first}'s Wishlist</span><Icon name="chevronRight" size={21}/></button>
      <Link className="unwrap__action" href={"/p/"+token+"/chat"}><Icon name="message" size={26}/><span>Message {first}</span><Icon name="chevronRight" size={21}/></Link>
    </div> : <div className={"unwrap__scene"+(pressed||opening?" is-opening":"")}>
      <img className="unwrap__scene-art" src="/img/unwrap-aura-approved.webp" width={709} height={1243} alt="" draggable={false} fetchPriority="high"/>
      <button className="unwrap__tap-gift" data-testid="match-gift" type="button" aria-label="Unwrap My Match" disabled={pressed||opening} onClick={finish}/>
      {(pressed||opening) && <span className="unwrap__opening-status" role="status">Opening your gift…</span>}
    </div>}
    {ready && <img className="unwrap__result-sprig" src="/img/reveal-reference-sprig.webp" alt="" aria-hidden="true"/>}
  </section>;
}

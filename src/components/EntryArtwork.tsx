import { useLayoutEffect, useSyncExternalStore } from "react";
import { Flor } from "./Flor";
import { Icon } from "./Icon";
import { Link } from "../lib/router";

type Variant = "welcome" | "loading";

// Keep this breakpoint in sync with the landscape entry CSS.
const WIDE_ENTRY = "(min-width: 960px), (min-width: 700px) and (orientation: landscape)";
function subscribeWideEntry(notify: () => void) {
  const media = window.matchMedia(WIDE_ENTRY);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}
const isWideEntry = () => window.matchMedia(WIDE_ENTRY).matches;
export function useWideEntry() {
  return useSyncExternalStore(subscribeWideEntry, isWideEntry, () => false);
}

/** Ask the mobile browser to tint its own chrome while branded art is shown. */
export function useEntryTheme() {
  useLayoutEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const previous = meta?.content;
    if (meta) meta.content = "#04170d";
    return () => { if (meta && previous !== undefined) meta.content = previous; };
  }, []);
}

/** Decorative wordmark, flower and rule. Actions and progress are live UI. */
export function EntryArtwork({ variant }: { variant: Variant }) {
  return <h1 className="entry-screen__brand"><img src={`/img/${variant}-brand.webp`} alt="Santacló. Secret Santa" width={780} height={variant === "welcome" ? 484 : 474} fetchPriority="high" /></h1>;
}

/** Desktop masthead uses live typography and the existing brand flower. */
export function DesktopEntryHeader({ loading = false }: { loading?: boolean }) {
  return <header className={`desktop-entry__header${loading ? " desktop-entry__header--loading" : ""}`}>
    <div className="desktop-entry__wordmark" aria-hidden="true"><Flor /><span>Santacló<span className="desktop-entry__period">.</span><small>Secret Santa</small></span></div>
    {!loading && <nav aria-label="Explore Santacló"><Link href="/gifts">Gift Guide</Link><Link href="/privacy">Privacy &amp; data use</Link></nav>}
  </header>;
}

/** Indeterminate, actual-request loading state. No fake progress or minimum delay. */
export function EntryLoading({ label }: { label: string }) {
  useEntryTheme();
  const wide = useWideEntry();
  if (wide) return <main className="entry-screen entry-screen--loading desktop-entry" aria-busy="true">
    <div className="entry-screen__frame desktop-entry__frame">
      <DesktopEntryHeader loading />
      <div className="desktop-entry__art desktop-entry__art--loading"><img className="entry-screen__gifts" src="/img/theme-giftbox.webp" alt="" fetchPriority="high" /></div>
      <div className="entry-screen__loading-body desktop-entry__body" role="status">
        <div className="desktop-entry__rule" aria-hidden="true"><Icon name="sparkle" size={26} /></div>
        <h1 className="desktop-entry__headline">Getting your exchange ready…</h1>
        <p className="desktop-entry__subtitle">Getting things in place and adding a little holiday magic.</p>
        <span className="visually-hidden">{label}</span>
        <div className="entry-screen__progress" role="progressbar" aria-label={label}><span /></div>
        <div className="desktop-entry__motifs" aria-hidden="true"><span><Icon name="users" size={30} />Your group</span><span><Icon name="gift" size={30} />Your exchange</span><span><Icon name="sparkle" size={30} />Holiday magic</span></div>
      </div>
    </div>
  </main>;
  return <main className="entry-screen entry-screen--loading" aria-busy="true">
    <div className="entry-screen__frame">
      <EntryArtwork variant="loading" />
      <div className="entry-screen__loading-body" role="status">
        <p className="entry-screen__loading-label" aria-hidden="true">Loading…</p>
        <span className="visually-hidden">{label}</span>
        <div className="entry-screen__progress" role="progressbar" aria-label={label}><span /></div>
      </div>
      <img className="entry-screen__gifts" src="/img/loading-gifts.webp" alt="" width={780} height={437} />
    </div>
  </main>;
}

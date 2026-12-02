import { useLayoutEffect } from "react";

type Variant = "welcome" | "loading";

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

/** Indeterminate, actual-request loading state. No fake progress or minimum delay. */
export function EntryLoading({ label }: { label: string }) {
  useEntryTheme();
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

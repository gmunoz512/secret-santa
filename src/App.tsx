import { lazy, Suspense, useEffect } from "react";
import { EntryLoading } from "./components/EntryArtwork";
import { watchAccount } from "./auth/account";
import { GroupsProvider } from "./lib/groups";
import { navigate, useLocation } from "./lib/router";
import { Home } from "./pages/Home";
import { Exchanges } from "./pages/Exchanges";
import { People } from "./pages/People";
import { Splash } from "./pages/Splash";
import { NameStep } from "./pages/NameStep";
import { Welcome } from "./pages/Welcome";
import { Ready } from "./pages/Ready";
import { Join } from "./pages/Join";
import { Claim } from "./pages/Claim";
import { NotFound } from "./pages/NotFound";
import { GiftGuideLink } from "./pages/GiftGuideLink";
import { SignIn } from "./pages/SignIn";

// Keep the entry and common lightweight screens immediately available.
// Larger feature screens load only on navigation; importing a chunk does
// not fetch any private exchange data or initialize a page.
function RouteLoadError() {
  return (
    <main className="empty-state" role="alert">
      <h1 className="section-head__title">Couldn't load this page.</h1>
      <p className="muted">Check your connection or refresh to get the latest version of Santacló.</p>
      <button type="button" className="btn btn--green" onClick={() => location.reload()}>Reload page</button>
    </main>
  );
}

const Wishes = lazy<typeof import("./pages/Wishes").Wishes>(() =>
  import("./pages/Wishes").then(m => ({ default: m.Wishes }), () => ({ default: RouteLoadError })),
);
const GiftGuide = lazy<typeof import("./pages/GiftGuide").GiftGuide>(() =>
  import("./pages/GiftGuide").then(m => ({ default: m.GiftGuide }), () => ({ default: RouteLoadError })),
);
const Wizard = lazy<typeof import("./pages/Wizard").Wizard>(() =>
  import("./pages/Wizard").then(m => ({ default: m.Wizard }), () => ({ default: RouteLoadError })),
);
const PersonPage = lazy<typeof import("./pages/PersonPage").PersonPage>(() =>
  import("./pages/PersonPage").then(m => ({ default: m.PersonPage }), () => ({ default: RouteLoadError })),
);
const AdminEntry = lazy<typeof import("./pages/AdminEntry").AdminEntry>(() =>
  import("./pages/AdminEntry").then(m => ({ default: m.AdminEntry }), () => ({ default: RouteLoadError })),
);

const Settings = lazy<typeof import("./pages/Settings").Settings>(() =>
  import("./pages/Settings").then(m => ({ default: m.Settings }), () => ({ default: RouteLoadError })),
);

const Info = lazy<typeof import("./pages/Info").About>(() =>
  import("./pages/Info").then(m => ({ default: m.About }), () => ({ default: RouteLoadError })),
);
const Help = lazy<typeof import("./pages/Info").Help>(() =>
  import("./pages/Info").then(m => ({ default: m.Help }), () => ({ default: RouteLoadError })),
);
const Privacy = lazy<typeof import("./pages/Privacy").Privacy>(() =>
  import("./pages/Privacy").then(m => ({ default: m.Privacy }), () => ({ default: RouteLoadError })),
);

const Quick = lazy<typeof import("./pages/Quick").Quick>(() =>
  import("./pages/Quick").then(m => ({ default: m.Quick }), () => ({ default: RouteLoadError })),
);

const SavedGroups = lazy<typeof import("./pages/SavedGroups").SavedGroups>(() =>
  import("./pages/SavedGroups").then(m => ({ default: m.SavedGroups }), () => ({ default: RouteLoadError })),
);

function RouteLoading() {
  const { path } = useLocation();
  if (path.startsWith("/p/")) return <EntryLoading label="Opening your exchange…" />;
  return <main className="empty-state" aria-busy="true"><p className="muted loading" role="status">Loading…</p></main>;
}

const TITLES: Record<string, string> = {
  "/home": "Santaclo: Secret Santa",
  "/exchanges": "My exchanges | Santaclo",
  "/saved-groups": "My saved groups | Santaclo",
  "/wishes": "My Wishlist | Santaclo",
  "/gifts": "Gift Guide | Santaclo",
  "/people": "People | Santaclo",
  "/settings": "Settings | Santaclo",
  "/privacy": "Privacy & data use | Santaclo",
  "/about": "About | Santaclo",
  "/help": "Help | Santaclo",
  "/signin": "Sign in | Santaclo",
  "/admin/gifts": "Gift admin | Santaclo",
};

// Old addresses from the first version keep working.
const MOVED: Record<string, string> = { "/groups": "/exchanges", "/ideas": "/gifts", "/new": "/new/occasion", "/signup": "/signin?mode=create", "/login": "/signin", "/start": "/" };

function Routes() {
  const { path, search } = useLocation();
  const join = path.match(/^\/join\/([a-z0-9]{4,16})\/?$/i);
  const claim = path.match(/^\/claim\/([a-z0-9]{4,16})\/?$/i);
  const person = path.match(/^\/p\/([A-Za-z0-9_-]{16,64})(?:\/([a-z]+))?\/?$/);
  const ready = path.match(/^\/ready\/([A-Za-z0-9_-]{16,64})\/?$/);
  const wizard = path.match(/^\/new\/([a-z]+)\/?$/);

  useEffect(() => {
    if (TITLES[path]) document.title = TITLES[path];
    if (MOVED[path]) navigate(MOVED[path], { replace: true });
  }, [path]);

  // Root always shows the branded splash and requires an explicit entry choice.
  if (path === "/") return <Splash />;
  if (path === "/home") return <Home />;
  if (path === "/name") return <NameStep />;
  if (path === "/welcome") return <Welcome />;
  if (path === "/exchanges") return <Exchanges />;
  if (path === "/saved-groups") return <SavedGroups />;
  if (path === "/wishes") return <Wishes startAdding={search.get("add") === "1"} />;
  if (path === "/gifts") return <GiftGuide search={search} />;
  if (path === "/people") return <People />;
  if (path === "/settings") return <Settings />;
  if (path === "/privacy") return <Privacy />;
  if (path === "/about") return <Info />;
  if (path === "/help") return <Help />;
  if (path === "/quick") return <Quick />;
  if (path === "/admin/gifts") return <AdminEntry />;
  if (path === "/signin") return <SignIn />;
  if (wizard) return <Wizard step={wizard[1]} />;
  if (ready) return <Ready key={ready[1]} token={ready[1]} />;
  if (join) return <Join key={join[1]} code={join[1]} />;
  if (claim) return <Claim key={claim[1]} code={claim[1]} />;
  // Wishlist reminder emails: remember the exchange from the private link, then open the Gift Guide.
  const guideLink = path.match(/^\/p\/([A-Za-z0-9_-]{16,64})\/gifts\/?$/);
  if (guideLink) return <GiftGuideLink key={guideLink[1]} token={guideLink[1]} />;
  if (person) {
    // ?tab= links from the first version map onto the new sections.
    const legacy = { match: "match", wishlist: "wishlist", group: "people", organize: "manage" }[search.get("tab") ?? ""];
    return <PersonPage key={person[1]} token={person[1]} section={person[2] ?? legacy ?? null} fresh={search.get("welcome")} />;
  }
  if (MOVED[path]) return null;
  return <NotFound />;
}

/** Warm the lazy tab chunks and header art while idle, so switching tabs
 * never waits on the network. Skipped on data-saver or slow connections. */
function prefetchTabs() {
  const conn = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g") return;
  const warm = () => {
    void import("./pages/Wishes").catch(() => undefined);
    void import("./pages/GiftGuide").catch(() => undefined);
    for (const src of ["/img/brand-gifts.webp", "/img/roster-santa-latino.svg", "/img/exchanges-envelopes.svg", "/img/wishlist-scroll.svg"]) {
      const img = new Image();
      img.src = src;
    }
  };
  if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 3000 });
  else setTimeout(warm, 1500);
}

export function App() {
  useEffect(watchAccount, []);
  useEffect(prefetchTabs, []);
  return (
    <GroupsProvider>
      <Suspense fallback={<RouteLoading />}>
        <Routes />
      </Suspense>
    </GroupsProvider>
  );
}

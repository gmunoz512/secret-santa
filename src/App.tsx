import { useEffect } from "react";
import { watchAccount } from "./auth/account";
import { GroupsProvider } from "./lib/groups";
import { navigate, useLocation } from "./lib/router";
import { Home } from "./pages/Home";
import { Exchanges } from "./pages/Exchanges";
import { Wishes } from "./pages/Wishes";
import { GiftGuide } from "./pages/GiftGuide";
import { People } from "./pages/People";
import { Settings } from "./pages/Settings";
import { Splash } from "./pages/Splash";
import { NameStep } from "./pages/NameStep";
import { Welcome } from "./pages/Welcome";
import { Wizard } from "./pages/Wizard";
import { Quick } from "./pages/Quick";
import { Ready } from "./pages/Ready";
import { Join } from "./pages/Join";
import { Claim } from "./pages/Claim";
import { PersonPage } from "./pages/PersonPage";
import { NotFound } from "./pages/NotFound";
import { AdminEntry } from "./pages/AdminEntry";
import { SignIn } from "./pages/SignIn";
import { Privacy } from "./pages/Privacy";

const TITLES: Record<string, string> = {
  "/home": "Santaclo: Secret Santa",
  "/exchanges": "My exchanges | Santaclo",
  "/wishes": "My Wishlist | Santaclo",
  "/gifts": "Gift Guide | Santaclo",
  "/people": "People | Santaclo",
  "/settings": "Settings | Santaclo",
  "/privacy": "Privacy & data use | Santaclo",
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
  if (path === "/wishes") return <Wishes initialTab={search.get("tab")} startAdding={search.get("add") === "1"} />;
  if (path === "/gifts") return <GiftGuide search={search} />;
  if (path === "/people") return <People />;
  if (path === "/settings") return <Settings />;
  if (path === "/privacy") return <Privacy />;
  if (path === "/quick") return <Quick />;
  if (path === "/admin/gifts") return <AdminEntry />;
  if (path === "/signin") return <SignIn />;
  if (wizard) return <Wizard step={wizard[1]} />;
  if (ready) return <Ready key={ready[1]} token={ready[1]} />;
  if (join) return <Join key={join[1]} code={join[1]} />;
  if (claim) return <Claim code={claim[1]} />;
  if (person) {
    // ?tab= links from the first version map onto the new sections.
    const legacy = { match: "match", wishlist: "wishlist", group: "people", organize: "manage" }[search.get("tab") ?? ""];
    return <PersonPage key={person[1]} token={person[1]} section={person[2] ?? legacy ?? null} fresh={search.get("welcome")} />;
  }
  if (MOVED[path]) return null;
  return <NotFound />;
}

export function App() {
  useEffect(watchAccount, []);
  return (
    <GroupsProvider>
      <Routes />
    </GroupsProvider>
  );
}

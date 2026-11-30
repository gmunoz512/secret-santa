import { useEffect } from "react";
import { GroupsProvider } from "./lib/groups";
import { useLocation } from "./lib/router";
import { Home } from "./pages/Home";
import { Groups } from "./pages/Groups";
import { Wishes } from "./pages/Wishes";
import { Settings } from "./pages/Settings";
import { Ideas } from "./pages/Ideas";
import { NewExchange } from "./pages/NewExchange";
import { Join } from "./pages/Join";
import { PersonPage } from "./pages/PersonPage";
import { NotFound } from "./pages/NotFound";

const TITLES: Record<string, string> = {
  "/": "Santaclaude: Secret Santa, sorted",
  "/groups": "My groups | Santaclaude",
  "/wishes": "Wishes | Santaclaude",
  "/settings": "Settings | Santaclaude",
  "/ideas": "Gift inspiration | Santaclaude",
  "/new": "Create a group | Santaclaude",
};

function Routes() {
  const { path, search } = useLocation();
  const join = path.match(/^\/join\/([a-z0-9]{4,16})\/?$/i);
  const person = path.match(/^\/p\/([A-Za-z0-9_-]{16,64})\/?$/);

  useEffect(() => {
    if (TITLES[path]) document.title = TITLES[path];
  }, [path]);

  if (path === "/") return <Home />;
  if (path === "/groups") return <Groups />;
  if (path === "/wishes") return <Wishes />;
  if (path === "/settings") return <Settings />;
  if (path === "/ideas") return <Ideas />;
  if (path === "/new") return <NewExchange />;
  if (join) return <Join code={join[1]} />;
  if (person) return <PersonPage key={person[1]} token={person[1]} fresh={search.get("welcome")} initialTab={search.get("tab")} />;
  return <NotFound />;
}

export function App() {
  return (
    <GroupsProvider>
      <Routes />
    </GroupsProvider>
  );
}

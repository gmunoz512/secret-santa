import { useEffect } from "react";
import { useLocation } from "./lib/router";
import { Home } from "./pages/Home";
import { NewExchange } from "./pages/NewExchange";
import { Join } from "./pages/Join";
import { PersonPage } from "./pages/PersonPage";
import { NotFound } from "./pages/NotFound";

export function App() {
  const { path, search } = useLocation();
  const join = path.match(/^\/join\/([a-z0-9]{4,16})\/?$/i);
  const person = path.match(/^\/p\/([A-Za-z0-9_-]{16,64})\/?$/);

  useEffect(() => {
    if (path === "/" || path === "/new") document.title = "Twine: Secret Santa, sorted";
  }, [path]);

  if (path === "/") return <Home />;
  if (path === "/new") return <NewExchange />;
  if (join) return <Join code={join[1]} />;
  if (person) return <PersonPage token={person[1]} fresh={search.get("welcome")} />;
  return <NotFound />;
}

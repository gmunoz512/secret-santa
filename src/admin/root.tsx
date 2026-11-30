import { lazy, Suspense, useEffect, useState } from "react";
import { NotFound } from "../pages/NotFound";
import { isAdmin, signInFrom } from "./session";
import { SignIn } from "./SignIn";
import "./admin.css";

const GiftAdmin = lazy(() => import("./GiftAdmin"));

type State = "checking" | "signin" | "admin" | "no";

export function AdminRoot() {
  const [hash] = useState(() => location.hash);
  const [state, setState] = useState<State>(hash === "#signin" ? "signin" : "checking");
  const [error, setError] = useState("");

  const check = async () => setState((await isAdmin()) ? "admin" : "no");

  useEffect(() => {
    history.replaceState(null, "", "/admin/gifts");
    if (hash.includes("access_token=") || hash.includes("error_description=")) {
      // Arrived from the email link (works once the Supabase Site URL points here).
      signInFrom(`x${hash}`).then(check, (e: Error) => {
        setError(e.message);
        setState("signin");
      });
    } else if (hash !== "#signin") void isAdmin().then((ok) => setState(ok ? "admin" : "no"));
  }, [hash]);

  if (state === "checking") return null;
  if (state === "signin") return <SignIn initialError={error} onSignedIn={check} />;
  if (state === "no") return <NotFound />;
  return (
    <Suspense fallback={null}>
      <GiftAdmin />
    </Suspense>
  );
}

import { lazy, Suspense, useEffect, useState } from "react";
import { isAdmin } from "../auth/session";
import { NotFound } from "../pages/NotFound";
import "./admin.css";

const GiftAdmin = lazy(() => import("./GiftAdmin"));

/** Loads the gift manager only after the database confirms this account is an admin. */
export function AdminRoot() {
  const [state, setState] = useState<"checking" | "admin" | "no">("checking");
  useEffect(() => {
    void isAdmin().then((ok) => setState(ok ? "admin" : "no"));
  }, []);
  if (state === "checking") return null;
  if (state === "no") return <NotFound />;
  return (
    <Suspense fallback={null}>
      <GiftAdmin />
    </Suspense>
  );
}

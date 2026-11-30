import { useEffect, useState, type ComponentType } from "react";
import { isSignedIn } from "../auth/session";
import { NotFound } from "./NotFound";

/**
 * /admin/gifts. Signed out, this is the ordinary not-found page and no admin code is
 * downloaded. Signed in, a small check asks the database whether this account is an admin;
 * the gift manager loads only if it is, and everyone else still gets the not-found page.
 */
export function AdminEntry() {
  const [maybe] = useState(isSignedIn);
  const [View, setView] = useState<ComponentType | "none" | null>(maybe ? null : "none");
  useEffect(() => {
    if (!maybe) return;
    import("../admin/root").then((m) => setView(() => m.AdminRoot), () => setView("none"));
  }, [maybe]);
  if (View === "none") return <NotFound />;
  return View ? <View /> : null;
}

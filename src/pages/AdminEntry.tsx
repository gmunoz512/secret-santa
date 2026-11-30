import { useEffect, useState, type ComponentType } from "react";
import { NotFound } from "./NotFound";

/** True when this visit could be an admin's: a sign-in in progress or a saved admin session. */
function mightBeAdmin(): boolean {
  const h = location.hash;
  return h === "#signin" || h.includes("access_token=") || h.includes("error_description=") || !!localStorage.getItem("santaclo:admin");
}

/**
 * /admin/gifts. Without a sign-in in progress or a saved admin session this is the
 * ordinary not-found page, and no admin code is downloaded. Otherwise the sign-in
 * code loads; the gift manager itself loads only after the database confirms the
 * signed-in user is an admin (see src/admin/root.tsx).
 */
export function AdminEntry() {
  const [maybe] = useState(mightBeAdmin);
  const [View, setView] = useState<ComponentType | "none" | null>(maybe ? null : "none");
  useEffect(() => {
    if (!maybe) return;
    import("../admin/root").then((m) => setView(() => m.AdminRoot), () => setView("none"));
  }, [maybe]);
  if (View === "none") return <NotFound />;
  return View ? <View /> : null;
}

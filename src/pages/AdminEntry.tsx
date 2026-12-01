import { lazy, Suspense, useSyncExternalStore, type ComponentType } from "react";
import { isSignedIn, subscribeToSession } from "../auth/session";
import { AdminSignIn } from "./AdminSignIn";
import { NotFound } from "./NotFound";

const AdminRoot = lazy<ComponentType>(
  () => import("../admin/root").then((m) => ({ default: m.AdminRoot }), () => ({ default: NotFound })),
);

/** The gift manager is loaded only after the signed-in account passes the server check. */
export function AdminEntry() {
  const signedIn = useSyncExternalStore(subscribeToSession, isSignedIn);
  if (!signedIn) return <AdminSignIn />;
  return <Suspense fallback={null}><AdminRoot /></Suspense>;
}

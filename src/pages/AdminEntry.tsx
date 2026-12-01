import { lazy, Suspense, useSyncExternalStore, type ComponentType } from "react";
import { signedInEmail, subscribeToSession } from "../auth/session";
import { AdminSignIn } from "./AdminSignIn";
import { NotFound } from "./NotFound";

const AdminRoot = lazy<ComponentType>(
  () => import("../admin/root").then((m) => ({ default: m.AdminRoot }), () => ({ default: NotFound })),
);

/** The gift manager is loaded only after the signed-in account passes the server check. */
export function AdminEntry() {
  const email = useSyncExternalStore(subscribeToSession, signedInEmail);
  if (!email) return <AdminSignIn />;
  return <Suspense fallback={null}><AdminRoot key={email} /></Suspense>;
}

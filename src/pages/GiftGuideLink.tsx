import { useEffect, useState } from "react";
import { EntryLoading } from "../components/EntryArtwork";
import { ApiError } from "../lib/api";
import { useGroups } from "../lib/groups";
import { navigate } from "../lib/router";
import { remember, restoreRemoved } from "../lib/saved";
import { NotFound } from "./NotFound";

/**
 * /p/<token>/gifts: the link in wishlist reminder emails. Opens the exchange exactly like
 * /p/<token> (checks the private link, restores and remembers the exchange on this device),
 * then continues to the Gift Guide, so the Gift Guide tab is the one highlighted.
 */
export function GiftGuideLink({ token }: { token: string }) {
  const { readExchange } = useGroups();
  const [error, setError] = useState("");
  const [connectionError, setConnectionError] = useState(false);

  useEffect(() => {
    let live = true;
    void restoreRemoved(token).catch(() => {});
    readExchange(token, true).then(
      (view) => {
        if (!live) return;
        if (!view) {
          setError("This link doesn't match anyone. Check you copied the whole link, or ask the organizer if you were removed.");
          return;
        }
        remember({ token, name: view.exchange.name, me: view.me.name });
        navigate("/gifts", { replace: true });
      },
      (e: unknown) => {
        if (!live) return;
        setConnectionError(true);
        setError(e instanceof ApiError ? e.message : "Could not open your exchange. Check your connection and try again.");
      },
    );
    return () => { live = false; };
  }, [token, readExchange]);

  if (error) return <NotFound message={error} retry={connectionError ? () => location.reload() : undefined} />;
  return <EntryLoading label="Opening the Gift Guide…" />;
}

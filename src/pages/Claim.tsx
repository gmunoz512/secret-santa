import { useEffect, useState } from "react";
import { InviteHead } from "../components/InviteHead";
import { Shell } from "../components/Shell";
import { ErrorNote } from "../components/ui";
import { api } from "../lib/api";
import { linkToken } from "../lib/auth";
import { navigate } from "../lib/router";
import { getDisplayName, markOnboarded, remember, setDisplayName } from "../lib/saved";
import type { Claim as ClaimInfo } from "../lib/types";
import { NotFound } from "./NotFound";

/** Personal invite for someone the organizer added by name. Works once. */
export function Claim({ code }: { code: string }) {
  const [info, setInfo] = useState<ClaimInfo | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getClaim(code).then(
      (c) => {
        if (!c) {
          setLoadError("This personal invite has already been used. If that wasn't you, ask the organizer for a new one. If it was, open the exchange from the device you used, or sign in.");
          return;
        }
        setInfo(c);
        document.title = `${c.name} | Santaclaude`;
      },
      (e) => setLoadError((e as Error).message),
    );
  }, [code]);

  if (loadError) return <NotFound message={loadError} />;
  if (!info) return <Shell><p className="loading muted">Opening your invite…</p></Shell>;

  const claim = async () => {
    setBusy(true);
    setError("");
    try {
      const { token } = await api.claim(code);
      remember({ token, name: info.name, me: info.person_name });
      markOnboarded();
      if (!getDisplayName()) setDisplayName(info.person_name);
      void linkToken(token);
      navigate(`/p/${token}?welcome=joined`, { replace: true });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Shell>
      <div className="join-page">
        <InviteHead e={info} />
        <div className="join-page__side">
          <section className="panel form-stack">
            <h2 className="subhead">Hi {info.person_name.split(" ")[0]}!</h2>
            <p className="muted">
              {info.organizer_name ?? "The organizer"} saved you a spot. Open your private page to {info.status === "drawn" ? "see who you drew" : "add your wishlist"}.
              This link works once, so open it on the phone or computer you'll use.
            </p>
            <ErrorNote>{error}</ErrorNote>
            <button type="button" className="btn btn--red btn--large btn--pill btn--block" disabled={busy} onClick={claim}>
              {busy ? "Opening…" : `I'm ${info.person_name}, open my page`}
            </button>
            <p className="muted small">Not {info.person_name}? Close this page and tell {info.organizer_name ?? "the organizer"}.</p>
          </section>
        </div>
      </div>
    </Shell>
  );
}

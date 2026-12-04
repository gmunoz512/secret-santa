import { useEffect, useState } from "react";
import { ContactField } from "../components/ContactField";
import { checkContact, emptyContact } from "../lib/contact";
import { InviteHead } from "../components/InviteHead";
import { EntryLoading } from "../components/EntryArtwork";
import { Shell } from "../components/Shell";
import { ErrorNote } from "../components/ui";
import { api } from "../lib/api";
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
  const [contact, setContact] = useState(emptyContact);
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    let active = true;
    api.getClaim(code).then(
      (c) => {
        if (!active) return;
        if (!c) {
          setLoadError("This personal invite has already been used. If that wasn't you, ask the organizer for a new one. If it was, open the exchange from the device you used, or paste your private link there.");
          return;
        }
        setInfo(c);
        document.title = `${c.name} | Santaclo`;
      },
      (e) => { if (active) setLoadError((e as Error).message); },
    );
    return () => { active = false; };
  }, [code]);

  if (loadError) return <NotFound message={loadError} />;
  if (!info) return <EntryLoading label="Opening your invite…" />;

  const saved = !!info.contact_hint && !changing;
  const claim = async () => {
    const c = saved ? ({ ok: true, contact: null } as const) : checkContact(contact, false);
    if (!c.ok) {
      setError(c.error);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { token } = await api.claim(code, c.contact);
      remember({ token, name: info.name, me: info.person_name });
      markOnboarded();
      if (!getDisplayName()) setDisplayName(info.person_name);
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
              {info.organizer_name ?? "The organizer"} saved you a spot. Open your private page to {info.status === "drawn" ? "see your match when it’s ready" : "add your wishlist"}.
              This link works once, so open it on the phone or computer you'll use.
            </p>
            {saved ? (
              <p className="muted small contact-hint">
                We'll send your private link to {info.contact_kind === "sms" ? "the number" : "the email"} {info.organizer_name ?? "the organizer"} saved ({info.contact_hint}).{" "}
                <button type="button" className="link-button" onClick={() => setChanging(true)}>Use a different one</button>
              </p>
            ) : (
              <ContactField
                value={contact}
                optional={!info.contact_hint}
                onChange={(d) => { setContact(d); setError(""); }}
                hint="So you can get back to your page from any phone. Only you and the organizer can see this, and it never shows who you drew."
              />
            )}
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

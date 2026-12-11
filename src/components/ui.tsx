import { useEffect, useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { isPrivateUrl, shareInvite } from "../lib/shareSafe";

export function Field({
  label,
  hint,
  optional,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; optional?: boolean }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional && <span className="field__optional"> (optional)</span>}
      </label>
      <input id={id} {...input} />
      {hint && <p className="field__hint">{hint}</p>}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="error-note" role="alert">
      {children}
    </p>
  );
}

/** A link people need to keep or pass on, with copy and (on phones) share. */
export function ShareLink({ url, label, shareText }: { url: string; label: string; shareText?: string }) {
  const [copied, setCopied] = useState(false);
  // A private /p/<token> link is only for its owner: never offer the share sheet for one.
  const privateLink = isPrivateUrl(url);
  const canShare = !privateLink && typeof navigator !== "undefined" && "share" in navigator && shareText !== undefined;

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    if (privateLink && !window.confirm("This link opens YOUR page, including your match. Copy it for yourself only. If you paste it into a chat, anyone who taps it gets into your page. To invite someone, use the invite link instead. Copy anyway?")) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  return (
    <div className="share">
      <span className="share__label">{label}{privateLink && <> · just for you</>}</span>
      <div className="share__row">
        <code className="share__url">{url.replace(/^https?:\/\//, "")}</code>
        <button type="button" className="btn btn--small" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
        {canShare && (
          <button
            type="button"
            className="btn btn--small btn--quiet"
            onClick={() => { void shareInvite({ title: shareText, text: shareText, url }); }}
          >
            Share
          </button>
        )}
      </div>
    </div>
  );
}

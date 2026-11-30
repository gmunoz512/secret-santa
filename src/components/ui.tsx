import { useEffect, useId, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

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

export function TextArea({
  label,
  hint,
  optional,
  ...input
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: ReactNode; optional?: boolean }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional && <span className="field__optional"> (optional)</span>}
      </label>
      <textarea id={id} {...input} />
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
  const canShare = typeof navigator !== "undefined" && "share" in navigator && shareText !== undefined;

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("Copy this link", url);
    }
  };

  return (
    <div className="share">
      <span className="share__label">{label}</span>
      <div className="share__row">
        <code className="share__url">{url.replace(/^https?:\/\//, "")}</code>
        <button type="button" className="btn btn--small" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
        {canShare && (
          <button
            type="button"
            className="btn btn--small btn--quiet"
            onClick={() => navigator.share({ title: shareText, text: shareText, url }).catch(() => {})}
          >
            Share
          </button>
        )}
      </div>
    </div>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 28 28" aria-hidden="true">
        <path d="M6 9 L11 4 H24 V24 H11 L6 19 Z" />
        <circle cx="10.5" cy="14" r="1.8" />
      </svg>
      Twine
    </span>
  );
}

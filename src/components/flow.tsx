// Building blocks for the phone-first flow screens (see STYLEGUIDE.md "Flow").
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { NAME_MAX, cleanName, nameProblem } from "../lib/names";
import { Link, navigate } from "../lib/router";
import { initials } from "../lib/saved";
import { Icon, type IconName } from "./Icon";
import { toast } from "./Toast";
import { PRIVATE_LINK_REFUSED, copyInvite, inviteUrlOrNull, mailtoInvite, shareInvite, smsInvite } from "../lib/shareSafe";

/** Phone: arrow + optional title/action in a slim bar. Desktop: a small text back link. */
export function BackBar({ href, label = "Back", right, onBack }: { href?: string; label?: string; right?: ReactNode; onBack?: () => void }) {
  const back = () => {
    if (onBack) onBack();
    else if (href) navigate(href);
    else history.back();
  };
  return (
    <div className="backbar">
      <button type="button" className="backbar__btn" onClick={back} aria-label={label}>
        <Icon name="arrowLeft" size={22} />
        <span className="backbar__label">{label}</span>
      </button>
      {right && <div className="backbar__right">{right}</div>}
    </div>
  );
}

export function Dots({ total, current, label }: { total: number; current: number; label?: string }) {
  return (
    <div className="dots" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={current + 1} aria-label={label ?? `Step ${current + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`dots__dot ${i <= current ? "is-on" : ""} ${i === current ? "is-current" : ""}`} />
      ))}
    </div>
  );
}

type RowProps = { icon: IconName; label: string; sub?: ReactNode; href?: string; onClick?: () => void; active?: boolean; tone?: "default" | "red"; disabled?: boolean; trailing?: ReactNode };
export function MenuRow({ icon, label, sub, href, onClick, active, tone = "default", disabled, trailing }: RowProps) {
  const inner = (
    <>
      <span className={`row-item__icon row-item__icon--${tone}`}><Icon name={icon} size={20} /></span>
      <span className="row-item__text">
        <span className="row-item__label">{label}</span>
        {sub && <span className="row-item__sub">{sub}</span>}
      </span>
      {trailing ?? <Icon name="chevronRight" size={18} className="row-item__chev" />}
    </>
  );
  const cls = `row-item ${active ? "is-active" : ""}`;
  if (href && !disabled) {
    return (
      <Link href={href} className={cls} aria-current={active ? "page" : undefined}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick} disabled={disabled} aria-pressed={active || undefined}>
      {inner}
    </button>
  );
}

export function Chip({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <span className="chip">
      <Icon name={icon} size={16} />
      {children}
    </span>
  );
}

export function Initial({ name, tone = "green", photo }: { name: string; tone?: "green" | "red" | "gold"; photo?: string | null }) {
  const [failed, setFailed] = useState<string | null>(null);
  const valid = photo?.startsWith("data:image/jpeg;base64,") && failed !== photo;
  return <span className={`initial initial--${tone}${valid ? " initial--photo" : ""}`} aria-hidden="true">{valid ? <img src={photo!} alt="" onError={() => setFailed(photo!)} /> : initials(name).slice(0, 1) || "?"}</span>;
}

/**
 * A person's name in a people list, with an inline rename: pencil → text field
 * with save (✓) and cancel (✕). Enter saves, Escape cancels. `sub` is the small
 * line under the name; `extra` sits after the pencil (other row actions).
 */
export function EditableName({ id, name, suffix, sub, people, canEdit, onRename, extra }: {
  id: string; name: string; suffix?: string; sub?: ReactNode;
  people: { id: string; name: string }[]; canEdit: boolean;
  onRename: (name: string) => Promise<void>; extra?: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const open = () => { setValue(name); setError(""); setEditing(true); };
  const cancel = () => { setEditing(false); setError(""); };
  const save = async () => {
    const next = cleanName(value);
    if (next === name) return cancel();
    const problem = nameProblem(next, people, id);
    if (problem) return setError(problem);
    setBusy(true);
    try {
      await onRename(next);
      setEditing(false);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (editing) {
    return (
      <form className="name-edit" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="name-edit__row">
          <label htmlFor={`rename-${id}`} className="visually-hidden">New name for {name}</label>
          <input
            id={`rename-${id}`} className="name-edit__input" value={value} maxLength={NAME_MAX} autoFocus autoComplete="off"
            aria-invalid={error ? true : undefined} aria-describedby={error ? `rename-${id}-error` : undefined}
            onChange={(e) => { setValue(e.target.value); setError(""); }}
            onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); } }}
          />
          <button className="round-btn round-btn--red" aria-label={`Save name for ${name}`} disabled={busy}><Icon name="check" size={18} strokeWidth={2.2} /></button>
          <button type="button" className="round-btn" aria-label="Cancel renaming" disabled={busy} onClick={cancel}><Icon name="close" size={18} /></button>
        </div>
        {error && <p id={`rename-${id}-error`} className="name-edit__error" role="alert">{error}</p>}
      </form>
    );
  }
  return (
    <>
      <span className="people-list__name">
        <span>{name}{suffix}</span>
        {sub && <small>{sub}</small>}
      </span>
      <span className="people-list__actions">
        {canEdit && (
          <button type="button" className="round-btn" aria-label={`Rename ${name}`} onClick={open}><Icon name="edit" size={18} /></button>
        )}
        {extra}
      </span>
    </>
  );
}

/** Bottom sheet on phones, centered dialog on desktop. */
export function Sheet({ open, onClose, title, children, className }: { open: boolean; onClose: () => void; title: string; children: ReactNode; className?: string }) {
  const sheetId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    if (open) return;
    const remember = () => {
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && focused.closest(".sheet")?.getAttribute("data-sheet-id") !== sheetId) opener.current = focused;
    };
    remember();
    document.addEventListener("focusin", remember);
    return () => document.removeEventListener("focusin", remember);
  }, [open, sheetId]);
  useEffect(() => {
    if (!open) return;
    const el = panel.current;
    if (!el) return;
    const previous = opener.current;
    const focusable = () => Array.from(el.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]")).filter((node) => node.tabIndex >= 0 && !node.matches(":disabled") && node.getClientRects().length > 0);
    const topmost = () => Array.from(document.querySelectorAll(".sheet__panel")).at(-1) === el;
    if (!el.contains(document.activeElement)) (focusable()[0] ?? el).focus();
    const onKey = (e: KeyboardEvent) => {
      if (!topmost()) return;
      if (e.key === "Escape") { if (e.defaultPrevented) return; e.preventDefault(); close.current(); return; }
      if (e.key !== "Tab") return;
      const items = focusable();
      const first = items[0], last = items.at(-1);
      if (!first || !last) { e.preventDefault(); el.focus(); return; }
      if (!el.contains(document.activeElement) || document.activeElement === el || (e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    const onFocus = (e: FocusEvent) => {
      if (topmost() && !el.contains(e.target as Node)) (focusable()[0] ?? el).focus();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    document.body.classList.add("has-sheet");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
      if (!document.querySelector(".sheet__panel")) document.body.classList.remove("has-sheet");
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className={`sheet${className ? ` ${className}` : ""}`} data-sheet-id={sheetId} role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="sheet__scrim" tabIndex={-1} aria-label="Close dialog" onClick={onClose} />
      <div className="sheet__panel" ref={panel} tabIndex={-1}>
        <div className="sheet__head">
          <h2 className="sheet__title">{title}</h2>
          <button type="button" className="round-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** QR code drawn in the browser (no third-party service ever sees the link). */
export function QrCode({ text, size = 220, label }: { text: string; size?: number; label: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(text, { margin: 1, width: size * 2, errorCorrectionLevel: "M", color: { dark: "#1f3d2b", light: "#fffcf6" } }).then(
      (url) => live && setSrc(url),
      () => live && setSrc(""),
    );
    return () => {
      live = false;
    };
  }, [text, size]);
  return src ? <img className="qr" src={src} width={size} height={size} alt={label} /> : <span className="qr qr--loading" style={{ width: size, height: size }} />;
}

export function canNativeShare(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

/** The four invite actions from the mockup: email, copy, QR, message. Public invite links only (see lib/shareSafe). */
export function InviteActions({ url, exchangeName, organizer }: { url: string; exchangeName: string; organizer?: string | null }) {
  const [qr, setQr] = useState(false);
  const safe = inviteUrlOrNull(url);
  if (!safe) return <p className="muted" role="status">The invite link isn't ready yet. Private links are never shared from here.</p>;
  const text = `${organizer ? `${organizer} invited you to` : "Join"} our Secret Santa, "${exchangeName}". Add your name here:`;
  const mail = mailtoInvite(safe, `You're invited: ${exchangeName}`, text)!;
  const message = async () => {
    const r = await shareInvite({ title: exchangeName, text, url: safe });
    if (r === "unavailable") window.location.assign(smsInvite(safe, text)!);
    if (r === "refused") toast(PRIVATE_LINK_REFUSED);
  };
  const copy = async () => {
    const r = await copyInvite(safe);
    if (r === "copied") toast("Invite link copied");
    else if (r === "failed") window.prompt("Copy this invite link", safe);
    else toast(PRIVATE_LINK_REFUSED);
  };
  return (
    <>
      <div className="rows">
        <MenuRow icon="mail" tone="red" label="Send Invite via Email" onClick={() => (location.href = mail)} />
        <MenuRow icon="link" tone="red" label="Copy Invite Link" sub={safe.replace(/^https?:\/\//, "")} onClick={copy} />
        <MenuRow icon="qr" tone="red" label="Share QR Code" onClick={() => setQr(true)} />
        <MenuRow icon="message" tone="red" label="Send via Message" onClick={message} />
      </div>
      <QrSheet open={qr} onClose={() => setQr(false)} url={safe} title="Scan to join" name={exchangeName} />
    </>
  );
}

function QrSheet({ open, onClose, url, title, name }: { open: boolean; onClose: () => void; url: string; title: string; name: string }) {
  const download = async () => {
    const data = await QRCode.toDataURL(url, { margin: 2, width: 800, color: { dark: "#1f3d2b", light: "#ffffff" } });
    const a = document.createElement("a");
    a.href = data;
    a.download = `${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "invite"}-qr.png`;
    a.click();
    toast("QR code saved");
  };
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="qr-sheet">
        <QrCode text={url} label={`QR code for ${name}`} />
        <p className="qr-sheet__name">{name}</p>
        <p className="muted qr-sheet__url">{url.replace(/^https?:\/\//, "")}</p>
        <div className="qr-sheet__actions">
          <button type="button" className="btn btn--outline btn--pill" onClick={download}>
            <Icon name="download" size={18} /> Save image
          </button>
          <button type="button" className="btn btn--red btn--pill" onClick={async () => { const r = await copyInvite(url); if (r === "copied") toast("Link copied"); else if (r === "failed") window.prompt("Copy this invite link", url); else toast(PRIVATE_LINK_REFUSED); }}>
            <Icon name="copy" size={18} /> Copy link
          </button>
        </div>
      </div>
    </Sheet>
  );
}

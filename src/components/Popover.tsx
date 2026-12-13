import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/** A button that opens a small floating panel; closes on outside click or Escape. */
export function Popover({
  label,
  button,
  children,
  className = "",
  align = "end",
  onOpen,
  onOpenChange,
}: {
  label: string;
  button: ReactNode;
  children: (close: () => void) => ReactNode;
  className?: string;
  align?: "start" | "end";
  onOpen?: () => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => { onOpenChange?.(open); }, [open, onOpenChange]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && ref.current?.contains(document.activeElement)) { setOpen(false); trigger.current?.focus(); } };
    const onFocus = (e:FocusEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("focusin", onFocus);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={`popover ${className}`} ref={ref}>
      <button ref={trigger} type="button" className="popover__trigger" aria-label={label} aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => { if (!open) onOpen?.(); setOpen((o) => !o); }}>
        {button}
      </button>
      {open && <div id={panelId} className={`popover__panel popover__panel--${align}`}>{children(() => setOpen(false))}</div>}
    </div>
  );
}

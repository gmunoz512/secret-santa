import { useEffect, useState } from "react";

const EVENT = "santaclaude:toast";

export function toast(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

export function Toaster() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      setMessage((e as CustomEvent<string>).detail);
      clearTimeout(t);
      t = setTimeout(() => setMessage(""), 2600);
    };
    window.addEventListener(EVENT, on);
    return () => {
      window.removeEventListener(EVENT, on);
      clearTimeout(t);
    };
  }, []);
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {message && <div className="toast">{message}</div>}
    </div>
  );
}

/** Copy text, falling back to a prompt when the clipboard is blocked. */
export async function copyText(text: string, done = "Link copied") {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    window.prompt("Copy this link", text);
  }
}

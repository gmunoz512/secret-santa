import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { timeLabel } from "../lib/format";
import type { Message } from "../lib/types";
import { ErrorNote } from "./ui";

type Props = {
  token: string;
  to: "giftee" | "santa";
  messages: Message[];
  theirLabel: string;
  placeholder: string;
  onSent: () => Promise<void>;
};

export function Thread({ token, to, messages, theirLabel, placeholder, onSent }: Props) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError("");
    try {
      await api.send(token, to, body);
      setBody("");
      await onSent();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="thread">
      {messages.length > 0 && (
        <ol className="thread__list" ref={listRef}>
          {messages.map((m) => (
            <li key={m.id} className={m.mine ? "bubble bubble--mine" : "bubble"}>
              <span className="bubble__who">{m.mine ? "You" : theirLabel}</span>
              <p>{m.body}</p>
              <time dateTime={m.created_at}>{timeLabel(m.created_at)}</time>
            </li>
          ))}
        </ol>
      )}
      <form className="thread__form" onSubmit={send}>
        <label className="visually-hidden" htmlFor={`msg-${to}`}>
          Message
        </label>
        <textarea
          id={`msg-${to}`}
          rows={2}
          maxLength={1000}
          placeholder={placeholder}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(e);
          }}
        />
        <button className="btn btn--primary" disabled={busy || !body.trim()}>
          Send
        </button>
      </form>
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}

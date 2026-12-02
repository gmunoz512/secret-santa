import { useRef, useState } from "react";
import { api } from "../lib/api";
import { Initial, Sheet } from "./flow";
import { ErrorNote } from "./ui";
import { toast } from "./Toast";

/** Square crop and re-encode locally: original files and metadata stay on device. */
async function portrait(file: File): Promise<string> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml" || file.size > 20 * 1024 * 1024) throw new Error("Choose a photo under 20 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("Choose a supported photo.");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Couldn't prepare the photo.");
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    for (const size of [160, 128, 96]) {
      canvas.width = canvas.height = size;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
      for (const quality of [.85, .7, .55]) {
        const result = canvas.toDataURL("image/jpeg", quality);
        if (result.startsWith("data:image/jpeg;base64,/9j/") && result.length <= 24576) return result;
      }
    }
    throw new Error("Couldn't compress that photo. Try another one.");
  } finally { URL.revokeObjectURL(url); }
}

export function ProfilePhoto({ token, person, reload, editable }: {
  token: string; person: { id: string; name: string; photo?: string | null; is_organizer: boolean };
  reload: () => Promise<void>; editable: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const save = async (file: File | null) => {
    setBusy(true); setError("");
    try {
      await api.setParticipantPhoto(token, person.id, file ? await portrait(file) : null);
      await reload(); setOpen(false); toast(file ? "Photo saved" : "Photo removed");
    } catch (e) { setError((e as Error).message || "Couldn't save the photo."); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  };
  const avatar = <Initial name={person.name} photo={person.photo} tone={person.is_organizer ? "red" : "green"} />;
  if (!editable) return avatar;
  return <>
    <button type="button" className="profile-photo__button" aria-label={`Edit photo for ${person.name}`} onClick={() => { setError(""); setOpen(true); }}>{avatar}<span aria-hidden="true" className="profile-photo__plus">+</span></button>
    <Sheet open={open} onClose={() => { if (!busy) setOpen(false); }} title={`${person.name}'s photo`}>
      <div className="profile-photo__editor section-stack">
        {avatar}
        <p className="muted">Visible to members of this exchange. Photos are optional and can be changed at any time.</p>
        <input ref={input} type="file" accept="image/*" className="visually-hidden" tabIndex={-1} aria-label={`Upload photo for ${person.name}`} disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) void save(file); }} />
        <button type="button" className="btn btn--green btn--pill" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Saving…" : person.photo ? "Replace photo" : "Choose photo"}</button>
        {person.photo && <button type="button" className="btn btn--outline btn--pill" disabled={busy} onClick={() => void save(null)}>Remove photo</button>}
        <ErrorNote>{error}</ErrorNote>
      </div>
    </Sheet>
  </>;
}

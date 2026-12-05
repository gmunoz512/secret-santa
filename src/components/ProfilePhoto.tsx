import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Initial, Sheet } from "./flow";
import { ErrorNote } from "./ui";
import { toast } from "./Toast";

const PHOTO_LIMIT = 24576;
const REVEAL_PHOTO_BYTES = 256 * 1024;
const JPEG_PREFIX = "data:image/jpeg;base64,";

/** Normalize browser JPEG output and drop optional metadata, including bulky color profiles.
 * The image has already been oriented, cropped and rendered in an sRGB canvas. */
function compactJpeg(bytes: Uint8Array, highResolution: boolean): string | null {
  if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255 ||
      bytes[bytes.length - 2] !== 255 || bytes[bytes.length - 1] !== 217) return null;
  const parts = [bytes.subarray(0, 2)];
  let pos = 2;
  let scan = false;
  while (pos < bytes.length - 2) {
    const start = pos;
    if (bytes[pos++] !== 255) return null;
    while (pos < bytes.length && bytes[pos] === 255) pos++;
    const marker = bytes[pos++];
    if (marker === 218) { // start of scan: keep compressed pixels and the end marker
      parts.push(bytes.subarray(start)); scan = true; break;
    }
    if (pos + 1 >= bytes.length) return null;
    const length = bytes[pos] * 256 + bytes[pos + 1];
    if (length < 2 || pos + length > bytes.length - 2) return null;
    // Keep JFIF (APP0) and Adobe (APP14), but discard other application metadata and comments.
    if (!(marker >= 225 && marker <= 239 && marker !== 238) && marker !== 254)
      parts.push(bytes.subarray(start, pos + length));
    pos += length;
  }
  if (!scan) return null;
  const size = parts.reduce((n, part) => n + part.length, 0);
  if (highResolution ? size > REVEAL_PHOTO_BYTES : JPEG_PREFIX.length + Math.ceil(size / 3) * 4 > PHOTO_LIMIT) return null;
  // Chunk the conversion so higher-resolution photos cannot overflow the stack.
  const chunks: string[] = [];
  for (const part of parts) {
    for (let offset = 0; offset < part.length; offset += 8192) {
      chunks.push(String.fromCharCode(...part.subarray(offset, offset + 8192)));
    }
  }
  const binary = chunks.join("");
  const result = JPEG_PREFIX + btoa(binary);
  return result.startsWith(JPEG_PREFIX + "/9j/") ? result : null;
}

/** Prefer asynchronous Blob encoding; some mobile browsers behave differently for data URLs. */
async function encodePortrait(canvas: HTMLCanvasElement, quality: number, highResolution: boolean): Promise<string | null> {
  try {
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob) {
      const result = compactJpeg(new Uint8Array(await blob.arrayBuffer()), highResolution);
      if (result) return result;
    }
  } catch { /* Try the alternate browser encoder. */ }
  try {
    const url = canvas.toDataURL("image/jpeg", quality);
    const comma = url.indexOf(",");
    if (comma === -1 || url.slice(0, comma).toLowerCase() !== "data:image/jpeg;base64") return null;
    const binary = atob(url.slice(comma + 1));
    return compactJpeg(Uint8Array.from(binary, c => c.charCodeAt(0)), highResolution);
  } catch { return null; }
}

/** Square crop and re-encode locally: original files and metadata stay on device. */
async function portrait(file: File, highResolution = false): Promise<string> {
  if (file.size > 20 * 1024 * 1024) throw new Error("Choose a photo under 20 MB.");
  if ((file.type && !file.type.startsWith("image/")) || file.type === "image/svg+xml" || [".svg", ".svgz"].some(ext => file.name.toLowerCase().endsWith(ext))) throw new Error("Choose a JPG, PNG or another supported photo.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("This photo format couldn't be opened. Try a JPG, PNG or a screenshot."));
      img.src = url;
    });
    if (!img.naturalWidth || !img.naturalHeight) throw new Error("Choose a supported photo.");
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    // Secret reveal pictures are displayed much larger than roster avatars.
    // Try higher dimensions first, never upscale a small source, and retain
    // a separate 256 KiB reveal limit and local-only metadata stripping.
    const sizes = highResolution
      ? [Math.min(side, 768), 640, 512, 448, 384, 320, 256, 224, 192, 160, 128, 96, 80, 64, 48].filter((n,i,a) => n <= side && a.indexOf(n) === i)
      : [160, 128, 96, 80, 64, 48];
    for (const size of sizes) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      try {
        const ctx = canvas.getContext("2d", { alpha: false, colorSpace: "srgb" });
        if (!ctx) throw new Error("Couldn't prepare the photo.");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, size, size);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
        for (const quality of highResolution ? [.9, .85, .78, .7] : [.85, .6]) {
          const result = await encodePortrait(canvas, quality, highResolution);
          if (result) return result;
        }
        // An independent JPEG encoder handles WebKit returning unusable canvas JPEGs.
        // Only the already-cropped pixels are read; nothing leaves the browser here.
        try {
          const { encode } = await import("jpeg-js");
          const pixels = ctx.getImageData(0, 0, size, size);
          const frame = { width: size, height: size, data: Uint8Array.from(pixels.data) };
          // Do not accept heavily blocky encodes of large portraits simply
          // to keep pixel dimensions. Prefer the next smaller, sharper image.
          for (const quality of highResolution && size > 192 ? [90, 85, 75, 65] : [80, 60, 40, 25]) {
            const result = compactJpeg(encode(frame, quality).data, highResolution);
            if (result) return result;
          }
        } catch { /* Try a smaller canvas before reporting a failure. */ }
      } finally { canvas.width = canvas.height = 0; }
    }
    throw new Error("This browser couldn't prepare a small JPEG. Try a screenshot or JPG.");
  } finally { URL.revokeObjectURL(url); }
}

/** Keep the actual native file input over the visible control: no synthetic click on
 * a clipped input, and resetting before selection lets the same file be picked again. */
function PhotoPicker({ label, action, busy, onSelect }: {
  label: string; action: string; busy: boolean; onSelect: (file: File) => void;
}) {
  return <label className="btn btn--green btn--pill photo-picker" aria-disabled={busy}>
    <span aria-hidden="true">{busy ? "Saving…" : action}</span>
    <input type="file" accept="image/*" aria-label={label} disabled={busy}
      onClick={e => { e.currentTarget.value = ""; }}
      onChange={e => {
        const file = e.currentTarget.files?.[0];
        e.currentTarget.value = "";
        if (file) onSelect(file);
      }} />
  </label>;
}

export function ProfilePhoto({ token, person, reload, editable, allowSecret = false }: {
  token: string; person: { id: string; name: string; photo?: string | null; is_organizer: boolean };
  reload: () => Promise<void>; editable: boolean; allowSecret?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (file: File | null) => {
    setBusy(true); setError("");
    try {
      await api.setParticipantPhoto(token, person.id, file ? await portrait(file) : null);
      await reload(); setOpen(false); toast(file ? "Photo saved" : "Photo removed");
    } catch (e) { setError((e as Error).message || "Couldn't save the photo."); }
    finally { setBusy(false); }
  };
  const avatar = <Initial name={person.name} photo={person.photo} tone={person.is_organizer ? "red" : "green"} />;
  if (!editable) return avatar;
  return <>
    <button type="button" className="profile-photo__button" aria-label={`Edit photo for ${person.name}`} onClick={() => { setError(""); setOpen(true); }}>{avatar}<span aria-hidden="true" className="profile-photo__plus">+</span></button>
    <Sheet open={open} onClose={() => { if (!busy) setOpen(false); }} title={`${person.name}'s photo`}>
      <div className="profile-photo__editor section-stack">
        {avatar}
        <p className="muted">Visible to members of this exchange. Photos are optional and can be changed at any time.</p>
        <PhotoPicker label={`Upload photo for ${person.name}`} action={person.photo ? "Replace photo" : "Choose photo"} busy={busy} onSelect={file => void save(file)} />
        {person.photo && <button type="button" className="btn btn--outline btn--pill" disabled={busy} onClick={() => void save(null)}>Remove photo</button>}
        <ErrorNote>{error}</ErrorNote>
        {allowSecret && open && <SecretPhotoEditor token={token} person={person} />}
      </div>
    </Sheet>
  </>;
}

/** Organizer-only controls; the secret photo is not in the normal view payload. */
function SecretPhotoEditor({ token, person }: { token: string; person: { id: string; name: string } }) {
  const [photo, setPhoto] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    api.revealPhoto(token, person.id).then(value => { if (current) setPhoto(value); }).catch(e => { if (current) setError((e as Error).message); });
    return () => { current = false; };
  }, [token, person.id, attempt]);
  const save = async (file: File | null) => {
    setBusy(true); setError("");
    try {
      const next = file ? await portrait(file, true) : null;
      await api.setRevealPhoto(token, person.id, next);
      setPhoto(next); toast(file ? "Secret picture saved" : "Secret picture removed");
    } catch (e) { setError((e as Error).message || "Couldn't save the secret picture."); }
    finally { setBusy(false); }
  };
  return <section className="secret-photo section-stack">
    <h3 className="subhead">Secret reveal picture</h3>
    <p className="muted">Organizer only. The person who draws {person.name} will see this picture instead of their regular photo when they open their gift tag. For the clearest reveal, choose the original photo rather than a screenshot or a previously compressed image. Secret pictures support up to 768 × 768 pixels and 256 KiB. Replace older secret pictures to use the improved upload quality.</p>
    {photo && <Initial name={person.name} photo={photo} tone="gold" />}
    {photo === undefined ? <>{error ? <button type="button" className="btn btn--outline btn--pill" onClick={() => { setError(""); setAttempt(a => a + 1); }}>Try again</button> : <p className="muted">Loading secret picture…</p>}</> : <>
      <PhotoPicker label={`Upload secret picture for ${person.name}`} action={photo ? "Replace secret picture" : "Add secret picture"} busy={busy} onSelect={file => void save(file)} />
      {photo && <button type="button" className="btn btn--outline btn--pill" disabled={busy} onClick={() => void save(null)}>Remove secret picture</button>}
    </>}
    <ErrorNote>{error}</ErrorNote>
  </section>;
}

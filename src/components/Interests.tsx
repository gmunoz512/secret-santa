import { useState } from "react";
import { api } from "../lib/api";
import type { Interests as InterestsValue } from "../lib/types";
import { ErrorNote } from "./ui";
import { toast } from "./Toast";

export const INTEREST_CHIPS = [
  "Coffee", "Sneakers", "Skincare", "Gaming", "Cooking", "Fitness",
  "Music", "Books", "Plants", "Tech", "Candles", "Sports",
  "Movies", "Baking", "Art", "Travel",
];

export const hasInterests = (v?: InterestsValue | null) =>
  !!v && ((v.interests?.length ?? 0) > 0 || !!v.into_lately?.trim());

/** Help Your Santa form, matching the brand-matched reference design. */
export function InterestsForm({ token, initial, onSaved, onSkip }: {
  token: string;
  initial?: InterestsValue | null;
  onSaved?: () => void | Promise<void>;
  onSkip?: () => void;
}) {
  const [picked, setPicked] = useState<string[]>(initial?.interests ?? []);
  const [into, setInto] = useState(initial?.into_lately ?? "");
  const [avoid, setAvoid] = useState(initial?.please_avoid ?? "");
  const [shirt, setShirt] = useState(initial?.shirt_size ?? "");
  const [shoe, setShoe] = useState(initial?.shoe_size ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toggle = (chip: string) =>
    setPicked((cur) => (cur.includes(chip) ? cur.filter((c) => c !== chip) : [...cur, chip]));
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await api.setMyInterests(token, {
        interests: picked,
        into_lately: into.trim() || null,
        please_avoid: avoid.trim() || null,
        shirt_size: shirt || null,
        shoe_size: shoe.trim() || null,
      });
      toast("Saved. Everyone in the exchange can see this on your wishlist.");
      await onSaved?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="interests-card" aria-label="Help Your Santa">
      <div className="interests-card__head">
        <div>
          <h2 className="interests-card__title">Help Your Santa</h2>
          <p className="muted">Tell your Santa a little about what you love. Even a few interests can make finding your gift easier.</p>
        </div>
        <img src="/img/wishlist-scroll.svg" alt="" className="interests-card__art" width={120} height={93} />
      </div>
      <div className="interests-field">
        <div className="interests-field__label"><span>I&rsquo;m into</span><small>{picked.length} selected</small></div>
        <div className="interest-chips">
          {INTEREST_CHIPS.map((chip) => (
            <button
              key={chip} type="button" aria-pressed={picked.includes(chip)}
              className={`interest-chip${picked.includes(chip) ? " is-on" : ""}`}
              onClick={() => toggle(chip)}
            >
              {picked.includes(chip) ? "✓ " : ""}{chip}
            </button>
          ))}
        </div>
      </div>
      <label className="interests-field">
        <span className="interests-field__label"><span>Into lately</span><small>optional</small></span>
        <textarea
          className="interests-input" rows={2} maxLength={280} value={into}
          placeholder="Sunday farmers markets, mystery novels, really good olive oil"
          onChange={(e) => setInto(e.target.value)}
        />
      </label>
      <label className="interests-field">
        <span className="interests-field__label"><span>Please avoid</span><small>optional</small></span>
        <input
          className="interests-input" maxLength={200} value={avoid}
          placeholder="No scented candles, please"
          onChange={(e) => setAvoid(e.target.value)}
        />
      </label>
      <div className="interests-field">
        <div className="interests-field__label"><span>Sizes</span><small>optional</small></div>
        <div className="interests-sizes">
          <label>
            <span>Shirt</span>
            <select className="interests-input" value={shirt} onChange={(e) => setShirt(e.target.value)}>
              <option value="">Skip</option>
              {["XS", "S", "M", "L", "XL", "XXL"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            <span>Shoe</span>
            <input className="interests-input" maxLength={12} value={shoe} placeholder="8.5" onChange={(e) => setShoe(e.target.value)} />
          </label>
        </div>
      </div>
      <p className="interests-privacy">Visible to everyone in this exchange. You can change these anytime in My Wishlist.</p>
      <ErrorNote>{error}</ErrorNote>
      <button type="button" className="btn btn--primary btn--pill interests-save" disabled={busy} onClick={save}>
        Save interests
      </button>
      {onSkip && (
        <button type="button" className="interests-skip" disabled={busy} onClick={onSkip}>Skip for now</button>
      )}
    </section>
  );
}

/** Read-only interests block for wishlist sheets, Santa's List and match. */
export function InterestsBlock({ name, value }: { name: string; value?: InterestsValue | null }) {
  const first = name.split(" ")[0];
  if (!hasInterests(value) && !value?.please_avoid && !value?.shirt_size && !value?.shoe_size) {
    return (
      <div className="interests-block interests-block--empty">
        <p className="interests-block__title">No interests yet</p>
        <p className="muted small">{first} skipped this step. They can add it anytime from My Wishlist, and a nudge from the organizer can point them there.</p>
      </div>
    );
  }
  const sizes = [
    value?.shirt_size && `Shirt ${value.shirt_size}`,
    value?.shoe_size && `Shoe ${value.shoe_size}`,
  ].filter(Boolean).join(" · ");
  return (
    <div className="interests-block">
      <p className="interests-block__title">
        {first} is into <span className="interests-visible-tag">Visible to everyone</span>
      </p>
      {(value?.interests?.length ?? 0) > 0 && (
        <div className="interest-chips interest-chips--static">
          {value!.interests!.map((chip) => <span key={chip} className="interest-chip is-on">✓ {chip}</span>)}
        </div>
      )}
      {value?.into_lately && <p className="interests-into">{value.into_lately}</p>}
      {value?.please_avoid && <p className="interests-avoid"><strong>Please avoid:</strong> {value.please_avoid}</p>}
      {sizes && <p className="muted small">{sizes}</p>}
    </div>
  );
}

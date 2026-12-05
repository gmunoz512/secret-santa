import { useId } from "react";
import { COUNTRIES, type ContactDraft } from "../lib/contact";

/**
 * "How should we send your private link?" Email or text. Used on join, setup,
 * personal invites, adding someone and editing a contact.
 */
export function ContactField({
  value,
  onChange,
  label = "Send my private link by",
  optional,
  who = "you",
  hint,
}: {
  value: ContactDraft;
  onChange: (d: ContactDraft) => void;
  label?: string;
  optional?: boolean;
  /** "you" on your own form; a first name when the organizer adds someone. */
  who?: string;
  hint?: string;
}) {
  const id = useId();
  const hintId = id+"-hint";
  const set = (patch: Partial<ContactDraft>) => onChange({ ...value, ...patch });
  const own = who === "you";
  return (
    <fieldset className="contact-field">
      <legend className="contact-field__legend">
        {label}
        {optional && <span className="field__optional"> (optional)</span>}
      </legend>
      <div className="seg contact-field__seg" role="radiogroup" aria-label="Send by">
        {(["email", "sms"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={value.kind === k}
            tabIndex={value.kind === k ? 0 : -1}
            onKeyDown={e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(e.key))return;e.preventDefault();const next=e.key==="Home"?"email":e.key==="End"?"sms":k==="email"?"sms":"email";if(next!==k)onChange({...value,kind:next,text:""});const buttons=e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');buttons?.[next==="email"?0:1]?.focus();}}
            className="seg__tab"
            onClick={() => value.kind !== k && onChange({ ...value, kind: k, text: "" })}
          >
            {k === "email" ? "Email" : "Text message"}
          </button>
        ))}
      </div>
      {value.kind === "email" ? (
        <div className="field">
          <label htmlFor={id}>{own ? "Your email" : `${who}'s email`}</label>
          <input
            id={id}
            aria-describedby={hintId}
            type="email"
            inputMode="email"
            autoComplete={own ? "email" : "off"}
            maxLength={200}
            placeholder="name@example.com"
            value={value.text}
            onChange={(e) => set({ text: e.target.value })}
          />
        </div>
      ) : (
        <div className="field">
          <label htmlFor={id}>{own ? "Your mobile number" : `${who}'s mobile number`}</label>
          <div className="contact-field__phone">
            <select
              aria-label="Country"
              value={value.country}
              onChange={(e) => set({ country: e.target.value })}
              className="contact-field__country"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.code} +{c.dial}
                </option>
              ))}
            </select>
            <input
              id={id}
              aria-describedby={hintId}
              type="tel"
              inputMode="tel"
              autoComplete={own ? "tel-national" : "off"}
              maxLength={24}
              placeholder={value.country === "US" || value.country === "CA" ? "(555) 201-4477" : "Mobile number"}
              value={value.text}
              onChange={(e) => set({ text: e.target.value })}
            />
          </div>
        </div>
      )}
      <p className="field__hint" id={hintId}>
        {value.kind === "sms" ? <>Phone numbers are contact details, not account credentials. <strong>Automatic text messages are not available.</strong> Keep the private link and share it manually. No phone verification is required.</> : hint ?? (own ? "Only you and the organizer can see this. We use it to send your private link, and never to show who you drew." : `Only you and ${who} can see this. We'll send ${who} their own private link.`)}
        {" "}<a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy &amp; data use</a>.
      </p>
    </fieldset>
  );
}

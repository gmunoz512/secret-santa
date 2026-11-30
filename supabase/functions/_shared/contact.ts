// How a person gets their private links: an email address or a mobile number
// (texts). One implementation shared by the browser, the edge functions and
// the tests. No imports, so it runs in Node, Vite and Deno.
// The database re-checks the normalised value (see app.normalize_contact).

export type ContactKind = "email" | "sms";
export type Contact = { kind: ContactKind; value: string };

export type Country = { code: string; name: string; dial: string; flag: string };

/** Countries in the phone picker. US first (the default), then alphabetical. */
export const COUNTRIES: Country[] = [
  { code: "US", name: "United States", dial: "1", flag: "🇺🇸" },
  { code: "AR", name: "Argentina", dial: "54", flag: "🇦🇷" },
  { code: "AU", name: "Australia", dial: "61", flag: "🇦🇺" },
  { code: "AT", name: "Austria", dial: "43", flag: "🇦🇹" },
  { code: "BE", name: "Belgium", dial: "32", flag: "🇧🇪" },
  { code: "BR", name: "Brazil", dial: "55", flag: "🇧🇷" },
  { code: "CA", name: "Canada", dial: "1", flag: "🇨🇦" },
  { code: "CL", name: "Chile", dial: "56", flag: "🇨🇱" },
  { code: "CO", name: "Colombia", dial: "57", flag: "🇨🇴" },
  { code: "DK", name: "Denmark", dial: "45", flag: "🇩🇰" },
  { code: "DO", name: "Dominican Republic", dial: "1", flag: "🇩🇴" },
  { code: "FI", name: "Finland", dial: "358", flag: "🇫🇮" },
  { code: "FR", name: "France", dial: "33", flag: "🇫🇷" },
  { code: "DE", name: "Germany", dial: "49", flag: "🇩🇪" },
  { code: "IN", name: "India", dial: "91", flag: "🇮🇳" },
  { code: "IE", name: "Ireland", dial: "353", flag: "🇮🇪" },
  { code: "IL", name: "Israel", dial: "972", flag: "🇮🇱" },
  { code: "IT", name: "Italy", dial: "39", flag: "🇮🇹" },
  { code: "JP", name: "Japan", dial: "81", flag: "🇯🇵" },
  { code: "MX", name: "Mexico", dial: "52", flag: "🇲🇽" },
  { code: "NL", name: "Netherlands", dial: "31", flag: "🇳🇱" },
  { code: "NZ", name: "New Zealand", dial: "64", flag: "🇳🇿" },
  { code: "NO", name: "Norway", dial: "47", flag: "🇳🇴" },
  { code: "PE", name: "Peru", dial: "51", flag: "🇵🇪" },
  { code: "PH", name: "Philippines", dial: "63", flag: "🇵🇭" },
  { code: "PL", name: "Poland", dial: "48", flag: "🇵🇱" },
  { code: "PT", name: "Portugal", dial: "351", flag: "🇵🇹" },
  { code: "PR", name: "Puerto Rico", dial: "1", flag: "🇵🇷" },
  { code: "SG", name: "Singapore", dial: "65", flag: "🇸🇬" },
  { code: "ZA", name: "South Africa", dial: "27", flag: "🇿🇦" },
  { code: "KR", name: "South Korea", dial: "82", flag: "🇰🇷" },
  { code: "ES", name: "Spain", dial: "34", flag: "🇪🇸" },
  { code: "SE", name: "Sweden", dial: "46", flag: "🇸🇪" },
  { code: "CH", name: "Switzerland", dial: "41", flag: "🇨🇭" },
  { code: "AE", name: "United Arab Emirates", dial: "971", flag: "🇦🇪" },
  { code: "GB", name: "United Kingdom", dial: "44", flag: "🇬🇧" },
];

export const E164 = /^\+[1-9]\d{7,14}$/;
const EMAIL = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/;

export type Checked = { ok: true; value: string } | { ok: false; error: string };

export function normalizeEmail(input: string): Checked {
  const v = input.trim().toLowerCase();
  if (!v) return { ok: false, error: "Enter your email address." };
  if (v.length > 200 || !EMAIL.test(v)) return { ok: false, error: "That email doesn't look right. Check for typos." };
  return { ok: true, value: v };
}

/**
 * A phone number in E.164 (+15551234567). `country` is the picker's ISO code
 * (US by default). Typing a leading "+" overrides the picker.
 */
export function normalizePhone(input: string, country = "US"): Checked {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Enter your mobile number." };
  if (/[^\d\s().+-]/.test(raw)) return { ok: false, error: "Phone numbers can only have digits, spaces, dashes and brackets." };
  let digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+") || raw.startsWith("00")) {
    if (raw.startsWith("00")) digits = digits.slice(2);
    const v = `+${digits}`;
    return E164.test(v) ? { ok: true, value: v } : { ok: false, error: "That number doesn't look right. Use +, the country code, then the number." };
  }
  const c = COUNTRIES.find((x) => x.code === country) ?? COUNTRIES[0];
  if (c.dial === "1") {
    if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
    if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) return { ok: false, error: "Enter a 10-digit number, like (555) 201-4477." };
    return { ok: true, value: `+1${digits}` };
  }
  if (digits.startsWith(c.dial) && digits.length > c.dial.length + 7) digits = digits.slice(c.dial.length);
  // Most countries drop the trunk "0" internationally; Italy keeps it.
  if (c.code !== "IT") digits = digits.replace(/^0+/, "");
  const v = `+${c.dial}${digits}`;
  if (digits.length < 6 || !E164.test(v)) return { ok: false, error: "That number doesn't look right for the country you picked." };
  return { ok: true, value: v };
}

export function normalizeContact(kind: ContactKind, input: string, country = "US"): Checked {
  return kind === "email" ? normalizeEmail(input) : normalizePhone(input, country);
}

/** Pretty form for showing a saved contact: "(555) 201-4477" for US numbers, else as stored. */
export function formatContact(c: Contact): string {
  if (c.kind === "sms" && /^\+1\d{10}$/.test(c.value)) {
    const d = c.value.slice(2);
    return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  }
  return c.value;
}

/** Masked for logs and confirmations: "g•••@example.com", "•••• 4477". */
export function maskContact(c: Contact): string {
  if (c.kind === "sms") return `•••• ${c.value.slice(-4)}`;
  const [user, domain] = c.value.split("@");
  return `${user.slice(0, 1)}•••@${domain}`;
}

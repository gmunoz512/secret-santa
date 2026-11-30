// Occasions and themes: the choices in the create-exchange wizard and the
// pictures they put on the exchange page and invite.
import type { Occasion, Theme } from "./types";

export const OCCASIONS: { id: Occasion; label: string; image: string | null }[] = [
  { id: "christmas", label: "Christmas", image: "/img/occ-christmas.webp" },
  { id: "hanukkah", label: "Hanukkah", image: "/img/occ-hanukkah.webp" },
  { id: "halloween", label: "Halloween", image: "/img/occ-halloween.webp" },
  { id: "thanksgiving", label: "Thanksgiving", image: "/img/occ-thanksgiving.webp" },
  { id: "newyear", label: "New Year's Eve", image: "/img/occ-newyear.webp" },
  { id: "other", label: "Other", image: null },
];

export const THEMES: { id: Theme; label: string }[] = [
  { id: "giftbox", label: "Gift box" },
  { id: "ornaments", label: "Ornaments" },
  { id: "snow", label: "Snowy trees" },
  { id: "red", label: "Red wrapping" },
  { id: "lights", label: "Warm lights" },
  { id: "knit", label: "Cozy knit" },
];

export const themeImage = (t: Theme | undefined, size: "lg" | "sm" = "lg") =>
  `/img/theme-${t ?? "giftbox"}${size === "sm" ? "-sm" : ""}.webp`;

export const occasionLabel = (o: Occasion | undefined) => OCCASIONS.find((x) => x.id === o)?.label ?? "Christmas";

/** A sensible default name for a new exchange, e.g. "Christmas Gift Exchange 2026". */
export function defaultExchangeName(o: Occasion, year: number): string {
  if (o === "other") return `Gift Exchange ${year}`;
  if (o === "newyear") return `New Year's Gift Exchange ${year}`;
  return `${occasionLabel(o)} Gift Exchange ${year}`;
}

/** The next date of the occasion on or after today (Hanukkah/Thanksgiving vary; best effort). */
export function defaultDate(o: Occasion, today: Date): string {
  const y = today.getFullYear();
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const next = (m: number, d: number) => {
    const t = new Date(y, m, d);
    return t < new Date(y, today.getMonth(), today.getDate()) ? new Date(y + 1, m, d) : t;
  };
  if (o === "christmas") return iso(next(11, 25));
  if (o === "newyear") return iso(next(11, 31));
  if (o === "halloween") return iso(next(9, 31));
  if (o === "thanksgiving") {
    const thanks = (yr: number) => {
      const first = new Date(yr, 10, 1).getDay();
      return new Date(yr, 10, 1 + ((4 - first + 7) % 7) + 21);
    };
    const t = thanks(y);
    return iso(t < new Date(y, today.getMonth(), today.getDate()) ? thanks(y + 1) : t);
  }
  return "";
}

export const BUDGETS = ["$10", "$20", "$25", "$30", "$50", "$75", "$100", "$150"];

import { occasionLabel, themeImage } from "../lib/catalog";
import { formatShortDate } from "../lib/format";
import type { Occasion, Theme } from "../lib/types";
import { Chip } from "./flow";

/** The themed top of an invite: banner photo, occasion, name, facts and the organizer's note. */
export function InviteHead({ e, people }: {
  e: { name: string; budget: string | null; exchange_date: string | null; message: string | null; organizer_name: string | null; occasion?: Occasion; theme?: Theme };
  people?: number;
}) {
  return (
    <header className="invite-head">
      <div className="invite-head__banner">
        <img src={themeImage(e.theme)} alt="" width={960} height={720} />
        <span className="invite-head__occasion">{occasionLabel(e.occasion)} gift exchange</span>
      </div>
      <div className="invite-head__body">
        <p className="invite-head__from">{e.organizer_name ? `${e.organizer_name} invited you to` : "You're invited to"}</p>
        <h1 className="invite-head__title">{e.name}</h1>
        <div className="chips">
          <Chip icon="calendar">{formatShortDate(e.exchange_date) ?? "Date TBD"}</Chip>
          <Chip icon="wallet">{e.budget ?? "No set budget"}</Chip>
          {people !== undefined && <Chip icon="users">{people}</Chip>}
        </div>
        {e.message && <blockquote className="note">{e.message}</blockquote>}
      </div>
    </header>
  );
}

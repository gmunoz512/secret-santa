import type { ReactNode } from "react";
import type { Person } from "../lib/types";
import { CONFIRMATION_ROSTERS, partitionParticipants, sortNoWishlistFirst } from "../lib/confirmationRosters";

/** Same confirmation categories as the shared invite, scoped to the current exchange.
 * People sitting out are kept separate, as they are excluded from the public roster. */
export function ConfirmationRosters({ people, renderPerson, prefix }: { people: Person[]; renderPerson: (person: Person) => ReactNode; prefix: string }) {
  const members = partitionParticipants(people);
  const groups = CONFIRMATION_ROSTERS.map(group => ({ ...group, people: sortNoWishlistFirst(members[group.id]) }));
  const { sittingOut } = members;
  return <>
    {groups.map(group => <section key={group.id} className="panel santa-roster" aria-labelledby={`${prefix}-${group.id}-list-title`}>
      <div className="santa-roster__head"><h3 className="subhead" id={`${prefix}-${group.id}-list-title`}><img className="santa-roster__art" src={`/img/${group.art}`} alt="" width={44} height={44} />{group.title}</h3><span className={`pill pill--${group.tone}`}>{group.people.length} {group.label}</span></div>
      {group.people.length ? <ul className="people-list">{group.people.map(renderPerson)}</ul> : <p className="muted">{group.empty}</p>}
    </section>)}
    {sittingOut.length > 0 && <section className="panel"><h3 className="subhead">Not participating in the draw</h3><ul className="people-list">{sittingOut.map(renderPerson)}</ul></section>}
  </>;
}


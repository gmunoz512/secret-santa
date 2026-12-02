import { GroupList, GroupsHeader } from "../components/GroupList";
import { Shell } from "../components/Shell";
import { OpenLink } from "../components/OpenLink";

export function Exchanges() {
  return (
    <Shell>
      <div className="page-head">
        <GroupsHeader title="My exchanges" as="h1" />
        <p className="muted page-head__note">
          Exchanges opened in this visit and any linked to your signed-in email. To return as a guest, open or paste your private link below.
        </p>
      </div>
      <GroupList />
      <OpenLink label="Have a link? Paste it" />
    </Shell>
  );
}

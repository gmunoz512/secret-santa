import { GroupList, GroupsHeader } from "../components/GroupList";
import { Shell } from "../components/Shell";
import { OpenLink } from "../components/OpenLink";

export function Exchanges() {
  return (
    <Shell>
      <div className="page-head">
        <GroupsHeader title="My exchanges" as="h1" />
        <p className="muted page-head__note">
          Exchanges you've opened on this device. On a new phone or computer, paste your private link below to bring one back.
        </p>
      </div>
      <GroupList />
      <OpenLink label="Have a link? Paste it" />
    </Shell>
  );
}

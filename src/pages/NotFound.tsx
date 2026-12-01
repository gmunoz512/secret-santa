import { Shell } from "../components/Shell";
import { Link } from "../lib/router";
import { GiftLineArt } from "../components/Art";

export function NotFound({ message }: { message?: string }) {
  return (
    <Shell>
      <div className="empty-state">
        <GiftLineArt className="empty-state__art" />
        <h1 className="section-head__title">Nothing under this tree.</h1>
        <p className="muted">{message ?? "This page doesn't exist. If someone sent you a link, check that you copied all of it."}</p>
        <Link href="/home" className="btn btn--green">
          Go to the home page
        </Link>
      </div>
    </Shell>
  );
}

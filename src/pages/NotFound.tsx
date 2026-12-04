import { Shell } from "../components/Shell";
import { Link } from "../lib/router";
import { GiftLineArt } from "../components/Art";

export function NotFound({ message, retry }: { message?: string; retry?: () => void }) {
  return (
    <Shell>
      <div className="empty-state">
        <GiftLineArt className="empty-state__art" />
        <h1 className="section-head__title">{retry ? "Couldn’t load your exchange" : "Nothing under this tree."}</h1>
        <p className="muted">{message ?? "This page doesn't exist. If someone sent you a link, check that you copied all of it."}</p>
        {retry && <button type="button" className="btn btn--red btn--pill" onClick={retry}>Try again</button>}
        <Link href="/home" className="btn btn--green">
          Go to the home page
        </Link>
      </div>
    </Shell>
  );
}

import { Shell } from "../components/Shell";
import { Link } from "../lib/router";

export function NotFound({ message }: { message?: string }) {
  return (
    <Shell>
      <div className="empty-state">
        <h1 className="display display--md">Nothing under this tree.</h1>
        <p className="lede">{message ?? "This page doesn't exist. If someone sent you a link, check that you copied all of it."}</p>
        <Link href="/" className="btn btn--primary">
          Go to the home page
        </Link>
      </div>
    </Shell>
  );
}

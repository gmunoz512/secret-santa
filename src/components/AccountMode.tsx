import { Link } from "../lib/router";

/** Only render after the account's administrator role has been checked. */
export function AccountMode({ admin, onNavigate }: { admin: boolean; onNavigate?: () => void }) {
  return (
    <nav className="seg account-mode" aria-label="Account view">
      <Link href="/home" className="seg__tab" aria-current={!admin ? "page" : undefined} onClick={onNavigate}>Customer</Link>
      <Link href="/admin/gifts" className="seg__tab" aria-current={admin ? "page" : undefined} onClick={onNavigate}>Admin</Link>
    </nav>
  );
}

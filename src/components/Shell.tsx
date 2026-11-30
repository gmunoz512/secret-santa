import type { ReactNode } from "react";
import { Link } from "../lib/router";
import { Logo } from "./ui";

export function Shell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="page">
      <header className="topbar">
        <Link href="/" className="topbar__home" aria-label="Twine home">
          <Logo />
        </Link>
      </header>
      <main className={wide ? "main main--wide" : "main"}>{children}</main>
    </div>
  );
}

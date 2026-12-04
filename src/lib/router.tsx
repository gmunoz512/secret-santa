// Minimal client-side router: a handful of routes don't need a dependency.
import { useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from "react";

const EVENT = "santaclaude:navigate";

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  if (opts.replace) history.replaceState(null, "", to);
  else history.pushState(null, "", to);
  window.dispatchEvent(new Event(EVENT));
  window.scrollTo(0, 0);
}

// All route consumers share a synchronous browser-location snapshot. A delayed
// data refresh cannot leave one component on an earlier route.
function subscribeLocation(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener(EVENT, update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener(EVENT, update);
  };
}
const readLocation = () => location.pathname + location.search + location.hash;

export function useLocation() {
  const snapshot = useSyncExternalStore(subscribeLocation, readLocation);
  const url = new URL(snapshot, location.origin);
  return { path: url.pathname, search: url.searchParams };
}

export function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(href);
  };
  return <a href={href} onClick={handle} {...rest} />;
}

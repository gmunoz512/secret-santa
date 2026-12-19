import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { EntryLoading } from "../components/EntryArtwork";
import { ExchangeRoster } from "../components/GroupCard";
import { OrganizerProgress } from "../components/ExchangeProgress";
import { upcomingLabel } from "../lib/engagement";
import { CornerRibbon, GiftLineArt } from "../components/Art";
import { BackBar, MenuRow } from "../components/flow";
import { Icon, type IconName } from "../components/Icon";
import { Popover } from "../components/Popover";
import { Shell, Wordmark } from "../components/Shell";
import { toast } from "../components/Toast";
import { ApiError } from "../lib/api";
import { occasionLabel, themeImage } from "../lib/catalog";
import { formatShortDate } from "../lib/format";
import { groupStatus, incomingCount, useGroups } from "../lib/groups";
import { Link, navigate } from "../lib/router";
import { CarryOverPrompt } from "../components/CarryOverPrompt";
import { InterestsForm, hasInterests } from "../components/Interests";
import { forget, forgetOnDevice, getSeen, listSaved, remember, restoreRemoved } from "../lib/saved";
import { signedInEmail } from "../auth/session";
import { isForeignPrivateLink } from "../lib/shareSafe";
import type { MyView } from "../lib/types";
import { NotFound } from "./NotFound";
import {
  ChatSection, DetailsSection, DrawSection, EditSection, InviteSection, LinkSection, ManageSection,
  InterestsSection, MatchSection, PeopleSection, ProfileSection, WishlistSection, type Props,
} from "./exchange/sections";

const POLL_MS = 10_000;

const SECTIONS = ["invite", "manage", "edit", "draw", "qr", "match", "wishlist", "interests", "chat", "people", "details", "profile"] as const;
export type Section = (typeof SECTIONS)[number];

const META: Record<Section, { label: string; icon: IconName; panel: ComponentType<Props> }> = {
  profile: { label: "My Profile", icon: "users", panel: ProfileSection },
  invite: { label: "Invite People", icon: "send", panel: InviteSection },
  manage: { label: "Manage Participants", icon: "users", panel: ManageSection },
  edit: { label: "Edit Details", icon: "edit", panel: EditSection },
  draw: { label: "Draw Names", icon: "shuffle", panel: DrawSection },
  qr: { label: "View Link / QR", icon: "qr", panel: LinkSection },
  match: { label: "View My Match", icon: "gift", panel: MatchSection },
  wishlist: { label: "My Wishlist", icon: "heart", panel: WishlistSection },
  interests: { label: "Help Your Santa", icon: "edit", panel: InterestsSection },
  chat: { label: "Exchange Chat", icon: "message", panel: ChatSection },
  people: { label: "Participants", icon: "users", panel: PeopleSection },
  details: { label: "Exchange Details", icon: "info", panel: DetailsSection },
};

function rowsFor(view: MyView): Section[] {
  const { me, exchange } = view;
  if (exchange.status === "drawn") {
    return [...(me.takes_part ? (["match", "wishlist"] as const) : []), "invite", me.is_organizer ? "manage" : "people", "details", "profile"];
  }
  if (me.is_organizer) return ["invite", "manage", "edit", "draw", "qr", ...(me.takes_part ? (["wishlist"] as const) : []), "profile"];
  return ["match", "wishlist", "invite", "people", "details", "profile"];
}

/** Screens 13–14: the exchange page. Phone: menu rows, each opening a panel. Desktop: rows left, panel right. */
export function PersonPage({ token, section: rawSection, fresh }: { token: string; section: string | null; fresh: string | null }) {
  const { groups, readExchange } = useGroups();
  // Only reuse the in-memory view belonging to this exact private membership.
  // A direct link without a loaded membership still fetches normally.
  const [view, setView] = useState<MyView | null>(() => groups?.find(g => g.saved.token === token && g.state === "ok")?.view ?? null);
  const requestVersion = useRef(0);
  const mounted = useRef(false);
  const pendingRead = useRef(false);
  const [error, setError] = useState("");
  const [connectionError, setConnectionError] = useState(false);
  const [welcome] = useState(fresh);
  const [skippedInterests, setSkippedInterests] = useState(false);
  // Was this exact link already opened on this device before this visit? (decided once, on arrival)
  const [knownOnDevice] = useState(() => listSaved().some(g => g.token === token));
  const overrideKey = `santaclo:open-private-link-anyway:${token.length}:${token.slice(0, 4)}${token.slice(-4)}`;
  const [overridden, setOverridden] = useState(() => { try { return sessionStorage.getItem(overrideKey) === "1"; } catch { return false; } });

  const load = useCallback(async (force = true) => {
    if (!mounted.current) return;
    const request = ++requestVersion.current;
    pendingRead.current = true;
    try {
      const v = await readExchange(token, force);
      if (!mounted.current || request !== requestVersion.current) return;
      if (!v) {
        setView(null);
        setConnectionError(false);
        setError("This link doesn't match anyone. Check you copied the whole link, or ask the organizer if you were removed.");
        return;
      }
      setError("");
      setConnectionError(false);
      setView(v);
      document.title = `${v.exchange.name} | Santaclo`;
    } catch (e) {
      if (!mounted.current || request !== requestVersion.current) return;
      setConnectionError(true);
      setError(e instanceof ApiError ? e.message : "Could not open your exchange. Check your connection and try again.");
    } finally {
      if (request === requestVersion.current) pendingRead.current = false;
    }
  }, [token, readExchange]);

  const invalidateLoad = useCallback(() => {
    mounted.current = false;
    pendingRead.current = false;
    requestVersion.current++;
  }, []);

  useEffect(() => {
    mounted.current = true;
    const first = setTimeout(() => void load(false), 0);
    if (fresh && location.pathname === `/p/${token}` && new URLSearchParams(location.search).has("welcome")) navigate(`/p/${token}`, { replace: true });
    const onFocus = () => { if (!pendingRead.current) void load(false); };
    const id = setInterval(() => { if (document.visibilityState === "visible" && navigator.onLine) onFocus(); }, POLL_MS);
    window.addEventListener("online", onFocus);
    window.addEventListener("focus", onFocus);
    return () => {
      invalidateLoad();
      clearTimeout(first);
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, load, invalidateLoad]);

  // An explicit private-link visit restores a hidden exchange, once per route.
  useEffect(() => { void restoreRemoved(token).catch(() => {}); }, [token]);

  useEffect(() => {
    if (view && !isForeignPrivateLink({ signedInEmail: signedInEmail(), knownOnDevice, overridden, me: view.me })) remember({ token, name: view.exchange.name, me: view.me.name });
  }, [token, view, knownOnDevice, overridden]);

  if (error && !view) return <NotFound message={error} retry={connectionError ? () => { void load(); } : undefined} />;
  if (!view) return <EntryLoading label="Opening your exchange…" />;

  const { exchange, me } = view;
  if (isForeignPrivateLink({ signedInEmail: signedInEmail(), knownOnDevice, overridden, me })) {
    return (
      <Shell>
        <div className="empty-state panel" style={{ padding: 24 }} data-testid="foreign-private-link">
          <GiftLineArt className="empty-state__art" />
          <h1 className="section-head__title">This is someone else's private link</h1>
          <p className="muted">You're signed in to Santaclo, and this link opens another person's page. Nothing from it was saved to your account or this device. If someone shared it with you by mistake, ask them for the invite link instead.</p>
          <Link href="/home" className="btn btn--green btn--pill">Go to my home</Link>
          <button type="button" className="btn btn--quiet" onClick={() => { try { sessionStorage.setItem(overrideKey, "1"); } catch { /* in-memory only */ } setOverridden(true); }}>This is my link, open it anyway</button>
        </div>
      </Shell>
    );
  }
  const drawn = exchange.status === "drawn";
  const rows = rowsFor(view);
  const requested = SECTIONS.includes(rawSection as Section) ? (rawSection as Section) : null;
  const organizerOnly = requested !== null && (["manage", "edit", "draw", "qr"] as Section[]).includes(requested);
  const asked = organizerOnly && !me.is_organizer ? "people" : requested;
  // Allow organizers to reach edit/manage/details after the draw from the … menu too.
  const active: Section = asked ?? rows[0];
  const status = groupStatus(view);
  const inDraw = view.participants.filter((p) => p.takes_part).length;
  const unread = Math.max(0, incomingCount(view) - getSeen(token));
  const base = `/p/${token}`;
  const Panel = META[active].panel;

  if (asked === "match" && view.giftee) return <Shell chrome="bare"><div className="match-fullscreen"><Panel token={token} view={view} reload={load}/></div></Shell>;

  return (
    <Shell chrome="back">
      {connectionError && <div className="panel form-stack" role="status"><p className="muted">Connection interrupted. Showing your last loaded exchange.</p><button type="button" className="btn btn--outline btn--pill" onClick={()=>void load()}>Retry connection</button></div>}
      <div className={`xpage ${asked ? "xpage--section" : "xpage--menu"}`}>
        <div className="xpage__menu">
          <div className="xpage__top">
            <BackBar href="/exchanges" label="Exchanges" />
            <span className="xpage__brand"><Wordmark /></span>
            <span className="xpage__top-spacer" aria-hidden="true" />
          </div>
          <article className="xcard">
            <div className="xcard__banner">
              <img src={exchange.theme === "ornaments" ? "/img/exchange-hero-reference.svg" : themeImage(exchange.theme)} alt="" width={960} height={720} />
              {exchange.theme !== "ornaments" && <CornerRibbon className="corner-ribbon corner-ribbon--card" />}
            </div>
            <div className="xcard__body">
              <div className="xcard__head">
                <div className="xcard__titles">
                  <p className="xcard__occasion">{occasionLabel(exchange.occasion)}{me.is_organizer ? " · You're organizing" : ` · Hi ${me.name.split(" ")[0]}`}</p>
                  <h1 className="xcard__title">{exchange.name}</h1>
                </div>
                <Popover label="More options" className="xcard__more" button={<span className="round-btn"><Icon name="more" /></span>}>
                  {(close) => (
                    <div className="menu">
                      
                      {me.is_organizer && drawn && (
                        <>
                          <Link href={`${base}/edit`} className="menu__item" onClick={close}><Icon name="edit" /><span>Edit details</span></Link>
                          <Link href={`${base}/details`} className="menu__item" onClick={close}><Icon name="shuffle" /><span>Reset the draw</span></Link>
                        </>
                      )}
                      {me.is_organizer && !drawn && (
                        <Link href={`${base}/details`} className="menu__item" onClick={close}><Icon name="info" /><span>Exchange details</span></Link>
                      )}
                      <button type="button" className="menu__item" onClick={() => { close(); if (confirm(`Forget ${exchange.name} on this device? You'll need your private link to get back in here. Nothing is deleted.`)) { forgetOnDevice(token); navigate("/exchanges", { replace: true }); toast("This device forgot the exchange"); } }}>
                        <Icon name="close" /><span>Forget this device</span>
                      </button>
                      <button type="button" className="menu__item menu__item--danger" onClick={async () => { close(); if (confirm(`Remove ${exchange.name} from your exchanges? If linked to your signed-in account, it stays hidden across devices. Otherwise, only this device. Reopen your private link to restore it. This does not delete the exchange.`)) { try { const synced = await forget(token); navigate("/exchanges", { replace: true }); toast(synced ? "Exchange removed from your account" : "Exchange removed from this device"); } catch { toast("Could not remove the exchange. Please try again."); } } }}>
                        <Icon name="trash" /><span>Remove exchange</span>
                      </button>
                    </div>
                  )}
                </Popover>
              </div>
              <span className={`pill pill--${status.tone}`}>{status.label}</span>
              <div className="xcard__meta">
                <span><Icon name="calendar" size={20} />{formatShortDate(exchange.exchange_date) ?? "Date TBD"}</span>
                <span><Icon name="gift" size={20} />{exchange.budget ?? "No budget"}</span>
                <span><Icon name="users" size={20} />{inDraw}</span>
              </div>
              {upcomingLabel(exchange.exchange_date) && <p className="xcard__when"><Icon name="calendar" size={19} />{upcomingLabel(exchange.exchange_date)}</p>}
              {me.takes_part && (
                <nav className="xcard__actions" aria-label="Help your Santa and exchange chat">
                  <Link href={`${base}/interests`} className={`xcard__action xcard__action--red${asked === "interests" ? " is-active" : ""}`}>
                    <Icon name="gift" size={24} /><span>Help Your Santa</span>
                  </Link>
                  {drawn && (
                    <Link href={`${base}/chat`} className={`xcard__action xcard__action--green${asked === "chat" ? " is-active" : ""}`}>
                      <Icon name="message" size={24} /><span>Exchange Chat{unread > 0 ? ` · ${unread} new` : ""}</span>
                      {unread > 0 && <span className="x-card__unread">{unread}</span>}
                    </Link>
                  )}
                </nav>
              )}
            </div>
          </article>

          {asked !== "wishlist" && <CarryOverPrompt token={token} view={view} reload={load} />}
          {me.is_organizer && <OrganizerProgress view={view} />}
          {welcome && (
            <div className="confirmed-banner" role="status">
              <span className="confirmed-banner__check" aria-hidden="true">✓</span>
              <div>
                <h2>{welcome === "organizer" ? "Your exchange is ready." : "You're confirmed!"}</h2>
                <p>{me.name.split(" ")[0]}, your spot in {exchange.name} is confirmed. This page is private to you. To invite someone, use <Link href={`${base}/invite`}>Invite</Link>.</p>
              </div>
            </div>
          )}
          {welcome && me.takes_part && !hasInterests(me) && !skippedInterests && (
            <InterestsForm token={token} initial={me} onSaved={load} onSkip={() => setSkippedInterests(true)} />
          )}

          <nav className="rows" aria-label="Exchange">
            {rows.map((r) => (
              <MenuRow
                key={r}
                icon={META[r].icon}
                label={META[r].label}
                href={`${base}/${r}${r === "match" ? "?view=match" : ""}`}
                active={asked === r}
                sub={r === "match" && !drawn ? "After the draw" : r === "chat" && unread > 0 ? `${unread} new` : r === "draw" && exchange.draw_at ? "Scheduled" : undefined}
                trailing={r === "chat" && unread > 0 ? <span className="x-card__unread">{unread}</span> : undefined}
              />
            ))}
          </nav>

        </div>

        {asked ? (
          <section className="xpage__detail" aria-label={META[active].label}>
            <BackBar href={base} label={exchange.name} />
            <h2 className="xpage__title">{META[active].label}</h2>
            <Panel token={token} view={view} reload={load} />
          </section>
        ) : (
          <section className="xpage__detail xpage__roster" aria-label="Exchange confirmation lists">
            <ExchangeRoster participants={view.participants} token={token} meId={view.me.id} />
          </section>
        )}
      </div>
    </Shell>
  );
}

export type WishItem = {
  id: string;
  title: string;
  url: string | null;
  price: string | null;
  notes: string | null;
  image_url?: string | null;
};

export type Message = { id: string; mine: boolean; body: string; created_at: string };

export type Interests = {
  interests?: string[];
  into_lately?: string | null;
  please_avoid?: string | null;
  shirt_size?: string | null;
  shoe_size?: string | null;
};

export type Person = Interests & {
  id: string;
  name: string;
  photo?: string | null;
  is_organizer: boolean;
  takes_part: boolean;
  wish_count: number;
  /** Added by the organizer and hasn't opened their personal invite yet. */
  pending?: boolean;
  /** Organizer only: the one-time code for a pending person's personal invite. */
  claim_code?: string | null;
  /** Organizer, or the person themself: how their private link reaches them. */
  contact_kind?: "email" | "sms" | null;
  contact?: string | null;
  /** Organizer only: the latest message we tried to send them (never what it says). */
  delivery?: Delivery | null;
  /** Organizer only: last organizer nudge sent to this person. */
  nudged_at?: string | null;
};

export type Delivery = {
  kind: "created" | "joined" | "invite" | "match" | "lost_link" | "rsvp_reminder" | "wishlist_reminder" | "message" | "nudge";
  channel: "email" | "sms";
  status: "queued" | "sending" | "sent" | "failed" | "dry_run";
  error: string | null;
  at: string;
};

export type Occasion = "christmas" | "hanukkah" | "halloween" | "thanksgiving" | "newyear" | "other";
export type Theme = "giftbox" | "ornaments" | "snow" | "red" | "lights" | "knit";

type ExchangeInfo = {
  name: string;
  budget: string | null;
  exchange_date: string | null;
  message: string | null;
  status: "open" | "drawn";
  drawn_at?: string | null;
  invite_code?: string | null;
  organizer_name: string | null;
  occasion?: Occasion;
  theme?: Theme;
  /** When a scheduled draw will run (null = the organizer draws by hand). */
  draw_at?: string | null;
  /** Organizer only: why the last scheduled draw couldn't run. */
  draw_error?: string | null;
};

export type MyView = {
  exchange: ExchangeInfo;
  me: Interests & {
    id: string;
    /** Short public referral id for this member's invite link; never the private token. */
    ref?: string | null;
    name: string;
    photo?: string | null;
    email: string | null;
    is_organizer: boolean;
    takes_part: boolean;
    contact_kind?: "email" | "sms" | null;
    contact?: string | null;
  };
  participants: Person[];
  my_wishlist: WishItem[];
  exclusions: { id: string; a_id: string; b_id: string }[] | null;
  giftee: (Interests & { name: string; photo?: string | null; wishlist: WishItem[]; thread: Message[] }) | null;
  santa: { thread: Message[] } | null;
};

export type Invite = Omit<ExchangeInfo, "invite_code" | "drawn_at" | "draw_at" | "draw_error"> & { people: string[]; roster?: { name: string; confirmed: boolean }[] };

export type Claim = Omit<ExchangeInfo, "invite_code" | "drawn_at" | "draw_at" | "draw_error"> & {
  person_name: string;
  /** The organizer already saved a contact for this person (masked, e.g. "•••• 4477"). */
  contact_kind?: "email" | "sms" | null;
  contact_hint?: string | null;
};

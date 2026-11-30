export type WishItem = {
  id: string;
  title: string;
  url: string | null;
  price: string | null;
  notes: string | null;
  image_url?: string | null;
};

export type Message = { id: string; mine: boolean; body: string; created_at: string };

export type Person = {
  id: string;
  name: string;
  is_organizer: boolean;
  takes_part: boolean;
  wish_count: number;
  /** Added by the organizer and hasn't opened their personal invite yet. */
  pending?: boolean;
  /** Organizer only: the one-time code for a pending person's personal invite. */
  claim_code?: string | null;
};

export type Occasion = "christmas" | "hanukkah" | "halloween" | "thanksgiving" | "newyear" | "other";
export type Theme = "giftbox" | "ornaments" | "snow" | "red" | "lights" | "knit";

export type ExchangeInfo = {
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
  me: { id: string; name: string; email: string | null; is_organizer: boolean; takes_part: boolean };
  participants: Person[];
  my_wishlist: WishItem[];
  exclusions: { id: string; a_id: string; b_id: string }[] | null;
  giftee: { name: string; wishlist: WishItem[]; thread: Message[] } | null;
  santa: { thread: Message[] } | null;
};

export type Invite = Omit<ExchangeInfo, "invite_code" | "drawn_at" | "draw_at" | "draw_error"> & { people: string[] };

export type Claim = Omit<ExchangeInfo, "invite_code" | "drawn_at" | "draw_at" | "draw_error"> & { person_name: string };

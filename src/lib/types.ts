export type WishItem = {
  id: string;
  title: string;
  url: string | null;
  price: string | null;
  notes: string | null;
};

export type Message = { id: string; mine: boolean; body: string; created_at: string };

export type Person = {
  id: string;
  name: string;
  is_organizer: boolean;
  takes_part: boolean;
  wish_count: number;
};

export type ExchangeInfo = {
  name: string;
  budget: string | null;
  exchange_date: string | null;
  message: string | null;
  status: "open" | "drawn";
  drawn_at?: string | null;
  invite_code?: string | null;
  organizer_name: string | null;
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

export type Invite = Omit<ExchangeInfo, "invite_code" | "drawn_at"> & { people: string[] };

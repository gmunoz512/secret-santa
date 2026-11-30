import { Shell } from "../components/Shell";

const IDEAS: { budget: string; note: string; items: string[] }[] = [
  {
    budget: "Under $15",
    note: "Small, useful, a little personal.",
    items: ["A really good pair of wool socks", "Fancy hot chocolate or loose-leaf tea", "A pocket notebook and a nice pen", "Hand cream for winter hands", "A small potted herb for the windowsill"],
  },
  {
    budget: "$15 to $30",
    note: "The sweet spot for most office and friend groups.",
    items: ["A paperback from their favourite author", "A candle that smells like a place they love", "A board game for two", "Local coffee beans with a tasting note card", "A cozy beanie or scarf"],
  },
  {
    budget: "$30 to $50",
    note: "Room for something they'd love but wouldn't buy themselves.",
    items: ["A cast-iron pan or good chef's knife", "Wireless earbuds case or a phone stand", "A class or workshop voucher", "A framed print of their city", "A quality throw blanket"],
  },
  {
    budget: "Over $50",
    note: "Go for an experience or a long-lasting upgrade.",
    items: ["Concert or theatre tickets", "A pour-over coffee kit", "A weekend-ready duffel bag", "A dinner out at a place they keep mentioning", "A Kindle or e-reader"],
  },
];

export function Ideas() {
  return (
    <Shell>
      <div className="page-head">
        <h1 className="section-head__title">Gift inspiration</h1>
        <p className="muted page-head__note">Stuck? Start with your giftee's wishlist, ask them a question anonymously, then borrow from these.</p>
      </div>
      <div className="ideas">
        {IDEAS.map((group) => (
          <section key={group.budget} className="panel idea">
            <h2 className="idea__budget">{group.budget}</h2>
            <p className="muted">{group.note}</p>
            <ul className="idea__list">
              {group.items.map((i) => <li key={i}>{i}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </Shell>
  );
}

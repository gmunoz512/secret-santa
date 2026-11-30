import { WishlistEditor } from "../../components/Wishlist";
import type { MyView } from "../../lib/types";

export function MyWishlistTab({ token, view, reload }: { token: string; view: MyView; reload: () => Promise<void> }) {
  return (
    <section className="block block--narrow">
      <h2 className="section-title">Your wishlist</h2>
      <p className="block__intro">Only the person who draws you can see this.</p>
      <WishlistEditor token={token} items={view.my_wishlist} onChange={reload} />
    </section>
  );
}

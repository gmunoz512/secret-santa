import { Shell } from "../components/Shell";
import { Link } from "../lib/router";

/** Factual product notice. Legal policy and operator details require separate review. */
export function Privacy() {
  return (
    <Shell>
      <article className="privacy-page">
        <div className="page-head">
          <h1 className="section-head__title">Privacy &amp; data use</h1>
          <p className="muted">How Santaclo handles your information when you organize or join a Secret Santa.</p>
        </div>
        <section className="panel">
          <h2 className="subhead">Information you provide</h2>
          <p>Exchange details, participant names, email addresses or mobile numbers, wishlists and messages are used to run your exchange. Accounts are optional. When you register or sign in, Supabase handles email and password authentication.</p>
        </section>
        <section className="panel">
          <h2 className="subhead">Who can see your information</h2>
          <p>Members can see the names of people in their exchange. Contact details are available to the relevant participant and the organizer. The organizer can manage invitations and see delivery status. Only your assigned Santa can see their purchase marks for your wishlist items. Those marks are stored with the assignment so the giver can access them using their private link on another device. Removing an item or resetting the draw deletes its purchase marks. Your assigned Santa can see your wishlist; the draw and anonymous messaging are designed not to reveal the sender's identity to the recipient.</p>
          <p>After names are drawn you can choose to share a mailing address with your current assigned Santa. The address is encrypted in active database storage, is not included in rosters or emails, and can be removed at any time. Access expires 30 days after sharing; a daily cleanup removes expired records, and resetting the draw deletes the record. Removing it cannot erase copies someone already made. Anyone holding your private exchange link can open your page. Keep it private and only share invitation links intended for your group.</p>
        </section>
        <section className="panel">
          <h2 className="subhead">Your browser and account</h2>
          <p>Exchanges you open with your private, invite or personal-invite link are remembered in this browser's storage on your device so you can get back in after closing the app. They are never sent anywhere else or added to web addresses. On a shared device, use "Forget this device" in Settings or on the exchange's menu. Your display name and certain preferences are saved in browser storage. Unfinished setup and account-imported links use tab-scoped storage. Remember Me controls whether your sign-in session persists beyond the tab. A verified account email can be used to find exchanges associated with that address. If you defer email verification, only the proposed email and Remember Me preference are held in the current tab; pending setup does not authenticate you or retrieve email-linked exchanges. Guest personal wishlists and gift preparation progress are saved in your browser. Verified signed-in accounts have a private personal wishlist stored with their account in Supabase and accessible from other signed-in devices. Previously saved account items can be explicitly imported. A personal wishlist is not shared unless you explicitly copy items into an exchange. Signing out closes access to the synced list; clearing it in Settings removes its items from your account. Verified accounts can also keep up to 12 private household profiles with separate wishlists. These profiles do not become exchange members or share information with other accounts. Use a nickname and only keep lists you have permission to manage; delete profiles from Wishlist when no longer needed.</p>
          <p>Signing out closes account-imported exchanges and forgets exchanges remembered on this device. To return, sign in or reopen your private link. Use <Link href="/settings">Settings</Link> to forget saved exchanges. Removing an individual exchange linked to your signed-in account saves a private hide preference across devices; reopening its private link restores it. Other exchanges can be removed from the current device. Neither action deletes your information or cancels an exchange.</p>
        </section>
        <section className="panel">
          <h2 className="subhead">Service providers and external links</h2>
          <p>Santaclo uses Vercel for website hosting and Supabase for exchange data and authentication. The delivery system supports Resend for email and Twilio for SMS. Organizers may enable optional exchange reminder emails. Each participant can turn off their own reminders in Exchange Details. Reminder emails are limited to one per type per exchange. When enabled, these services receive information needed to deliver your private link. Standard message and data rates may apply; reply STOP to opt out of SMS.</p>
          <p>Google Fonts and externally hosted product photos may make requests to other providers. Product links can open third-party stores. The separate retailer search sends only your entered search words to the selected store when you open its link; no private exchange link or contact data is included. A wishlist URL may be requested by the link-preview service to find a product image.</p>
          <p>As an Amazon Associate I earn from qualifying purchases. Third-party shops have their own privacy and purchase terms.</p>
        </section>
        <section className="panel">
          <h2 className="subhead">Your choices</h2>
          <p>Use guest access, change your display name, update your contact details from your exchange, or forget saved exchange links in Settings. Avoid entering sensitive information in wishlists or anonymous messages. For a lost private link, use the recovery form in Settings.</p>
          <Link href="/settings" className="btn btn--green btn--pill">Open Settings</Link>
        </section>
      </article>
    </Shell>
  );
}

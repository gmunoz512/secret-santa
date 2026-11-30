import { useEffect } from "react";
import { CornerRibbon } from "../components/Art";
import { BackBar } from "../components/flow";
import { Icon, type IconName } from "../components/Icon";
import { toast } from "../components/Toast";
import { Link, navigate } from "../lib/router";
import { markOnboarded } from "../lib/saved";

const STEPS: { icon: IconName; label: string }[] = [
  { icon: "gift", label: "Choose your occasion" },
  { icon: "edit", label: "Add the details" },
  { icon: "users", label: "Invite your crew" },
  { icon: "sparkle", label: "We'll handle the draw" },
];

/** Screen 3: what happens next, then straight into the wizard. */
export function Welcome({ signedIn }: { signedIn: boolean }) {
  useEffect(() => {
    document.title = "Welcome | Santaclaude";
    markOnboarded();
    if (signedIn) {
      toast("You're signed in");
      navigate("/welcome", { replace: true });
    }
  }, [signedIn]);

  return (
    <div className="welcome-screen">
      <div className="welcome-screen__card">
        <CornerRibbon className="corner-ribbon" />
        <BackBar href="/" label="Home" />
        <h1 className="flow-title welcome-screen__title">
          Welcome to <span className="nowrap">Santaclaude! <span aria-hidden="true">✨</span></span>
        </h1>
        <p className="muted welcome-screen__lede">Let's set up your first exchange in a few simple steps.</p>
        <ol className="steps-card">
          {STEPS.map((s) => (
            <li key={s.label}>
              <span className="steps-card__icon"><Icon name={s.icon} size={20} /></span>
              {s.label}
            </li>
          ))}
        </ol>
        <Link href="/new/occasion" className="btn btn--red btn--large btn--pill btn--block">
          Create an Exchange
        </Link>
        <Link href="/" className="welcome-screen__later">Maybe later</Link>
      </div>
    </div>
  );
}

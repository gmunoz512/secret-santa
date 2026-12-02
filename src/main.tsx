import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { routeEmailSignIn } from "./auth/session";
import { moveToNewHome } from "./lib/carry";
import { migrateAccountLinks } from "./lib/saved";
import "./styles/app.css";
import "./styles/flow.css";
import "./styles/gifts.css";

if (!moveToNewHome()) {
  migrateAccountLinks();
  // A history-restored public document must not resurrect an old guest session.
  window.addEventListener("pageshow", (event) => { if (event.persisted) location.reload(); });
  routeEmailSignIn();
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

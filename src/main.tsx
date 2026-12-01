import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { routeEmailSignIn } from "./auth/session";
import { moveToNewHome } from "./lib/carry";
import "./styles/app.css";
import "./styles/flow.css";
import "./styles/gifts.css";

if (!moveToNewHome()) {
  routeEmailSignIn();
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

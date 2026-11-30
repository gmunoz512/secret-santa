import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { consumeRedirect, syncAccount } from "./lib/auth";
import "./styles/app.css";
import "./styles/flow.css";

// A magic-link or Google/Apple sign-in lands here with the session in the URL
// hash; take it before the first render so it never shows in the address bar.
void consumeRedirect().then((signedIn) => {
  if (!signedIn) void syncAccount();
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

import { refreshStore } from "./catalog";

history.scrollRestoration = "manual";
function openAdmin() {
  if (location.hash === "#admin" || /^\/admin\/?$/.test(location.pathname)) {
    location.replace("/admin.html");
    return true;
  }
  return false;
}
window.addEventListener("hashchange", openAdmin);
if (!openAdmin()) {
  if (["", "#home", "#la-molina"].includes(location.hash)) {
    const hero = new Image();
    hero.fetchPriority = "high";
    hero.src = matchMedia("(max-width:760px)").matches
      ? "/editorial/13.webp"
      : "/editorial/0.webp";
  }
  refreshStore()
    .catch(() => {
      console.warn("Using packaged catalog");
    })
    .finally(() =>
      createRoot(document.getElementById("root")).render(
        <StrictMode>
          <App />
        </StrictMode>,
      ),
    );
}

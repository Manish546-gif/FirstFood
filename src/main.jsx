import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

import { preload } from "react-dom";
import { routeImage, refreshStore } from "./catalog";

const leadImage = routeImage(location.hash);
if (leadImage) preload(leadImage, { as: "image", fetchPriority: "high" });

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

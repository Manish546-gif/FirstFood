import { createRoot } from "react-dom/client";
import "./index.css";
import Admin from "./Admin";
import { refreshStore } from "./catalog";

createRoot(document.getElementById("root")).render(
  <Admin refreshStore={refreshStore} />,
);

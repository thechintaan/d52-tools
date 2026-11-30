import React from "react";
import ReactDOM from "react-dom/client";
import "@d52/tokens/tokens.css";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/500.css";
import "@/index.css";
import App from "@/App";

// The Emergent original wrapped this in a TanStack QueryClientProvider that nothing used.
// Removed: the app has no server calls. Add it back only when a cloud storage adapter lands.
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

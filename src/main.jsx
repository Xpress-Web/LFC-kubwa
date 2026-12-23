import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

const root = createRoot(document.getElementById("root"));

const missing = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"].filter(
  (name) => !import.meta.env[name]
);

if (missing.length > 0) {
  // Friendly message instead of a blank page if the site was deployed without its settings.
  root.render(
    <div style={{ maxWidth: 560, margin: "15vh auto", padding: 24, fontFamily: "sans-serif" }}>
      <h1>Site not configured</h1>
      <p>
        This website is missing its Supabase settings ({missing.join(", ")}).
        Add them in your hosting dashboard (Environment Variables) or in a
        local <code>.env</code> file, then rebuild. See README.md.
      </p>
    </div>
  );
} else {
  import("./App.jsx").then(({ default: App }) => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  });
}
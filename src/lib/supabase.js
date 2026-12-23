import { createClient } from "@supabase/supabase-js";

// -----------------------------------------------------------------------
// Supabase connection. The values come ONLY from environment variables
// (see .env.example) — nothing is hardcoded in the source code.
//
// VITE_SUPABASE_ANON_KEY is the "public / anon" key. It is designed to be
// visible in the browser. What actually protects your data is Row Level
// Security in supabase/schema.sql, NOT hiding this key. NEVER put the
// "service_role" key in this project.
// -----------------------------------------------------------------------

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill them in."
  );
}

export const supabase = createClient(url, anonKey, {
  auth: {
    // Admin session lives only for the browser tab (closes when tab closes).
    persistSession: true,
    storage: window.sessionStorage,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

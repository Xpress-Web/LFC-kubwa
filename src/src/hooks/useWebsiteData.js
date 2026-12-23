import { useEffect, useState } from "react";
import { fetchAll } from "../lib/db";

// Public pages read through this hook.
//
// Built so a busy site (many visitors at once) stays fast and never breaks:
//  - results are cached in memory, so moving between pages is instant
//  - a background refresh runs at most every 30s (and when the tab is re-opened)
//  - a slow / failed request never leaves an endless spinner: the page just
//    shows what it has (or its empty state)
//  - visitors use plain REST requests (no long-lived connections), so traffic
//    spikes don't hit realtime connection limits

const STALE_MS = 30_000;
const TIMEOUT_MS = 10_000;
const cache = new Map(); // key -> { data, at }

const withTimeout = (promise) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS)
    ),
  ]);

export default function useWebsiteData(key) {
  const cached = cache.get(key);

  const [state, setState] = useState({
    data: cached?.data || [],
    loading: !cached,
    error: null,
  });

  useEffect(() => {
    let alive = true;

    const load = async (force = false) => {
      const hit = cache.get(key);
      if (!force && hit && Date.now() - hit.at < STALE_MS) return;

      try {
        const data = await withTimeout(fetchAll(key));
        cache.set(key, { data, at: Date.now() });
        if (alive) setState({ data, loading: false, error: null });
      } catch (error) {
        console.error(`Could not load ${key}:`, error);
        if (alive) setState((prev) => ({ ...prev, loading: false, error }));
      }
    };

    load();

    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [key]);

  return state;
}

// Lets the admin panel make public pages refresh right after a save.
export function clearWebsiteDataCache() {
  cache.clear();
}

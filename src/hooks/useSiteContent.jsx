import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { DEFAULTS } from "../lib/siteContent";
import { safeUrl } from "../utils/security";
import { useChurch } from "./useChurchInfo";

// Every picture and piece of writing the admin can edit lives in the
// `site_content` table. Until the admin saves something, the built-in
// default is shown, so a page can never be empty or broken.

const SiteContext = createContext({
  t: (key) => DEFAULTS[key] ?? "",
  img: (_key, fallback) => fallback,
  reload: () => {},
});

export function SiteContentProvider({ children }) {
  const church = useChurch();
  const [values, setValues] = useState({});

  const reload = useCallback(async () => {
    try {
      const { data, error } = await supabase.from("site_content").select("key, value");
      if (error) throw error;
      setValues(Object.fromEntries((data || []).map((row) => [row.key, row.value])));
    } catch (error) {
      // Site still works with the built-in texts and pictures.
      console.error("Could not load site content:", error);
    }
  }, []);

  useEffect(() => {
    reload();

    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  const value = useMemo(() => {
    const fill = (text) =>
      text
        .replace(/\{church\}/g, church.fullName || church.churchName || "")
        .replace(/\{name\}/g, church.churchName || "");

    return {
      t: (key) => {
        const saved = values[key];
        return fill(saved !== undefined && saved !== "" ? saved : DEFAULTS[key] ?? "");
      },
      img: (key, fallback) => safeUrl(values[key]) || fallback,
      reload,
    };
  }, [values, church.fullName, church.churchName, reload]);

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);

/** Shows text with line breaks where the admin pressed Enter. */
export function Lines({ text }) {
  const parts = String(text ?? "").split("\n");
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {part}
    </Fragment>
  ));
}

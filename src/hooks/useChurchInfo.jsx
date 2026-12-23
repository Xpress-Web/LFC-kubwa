import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// Church name, address, phone, email, bank details and social links all come
// from the `church_info` table, so the admin can change them from the
// dashboard and every page updates. Nothing here is hardcoded.

const EMPTY = {
  churchName: import.meta.env.VITE_SITE_NAME || "",
  branch: "",
  address: "",
  phone: "",
  email: "",
  bankName: "",
  accountName: "",
  accountNumber: "",
  facebookUrl: "",
  youtubeUrl: "",
  instagramUrl: "",
  youtubeChannelId: "",
};

const toCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

function withHelpers(info) {
  const place = [info.churchName, info.address].filter(Boolean).join(", ");
  return {
    ...info,
    // "Living Faith Church • Phase 4, NEPA Road, Kubwa"
    tagline: [info.churchName, info.branch].filter(Boolean).join(" • "),
    // "Living Faith Church, Phase 4, NEPA Road, Kubwa"
    fullName: [info.churchName, info.branch].filter(Boolean).join(", "),
    phoneHref: info.phone ? `tel:${info.phone.replace(/[^\d+]/g, "")}` : "",
    emailHref: info.email ? `mailto:${info.email}` : "",
    mapsUrl: place
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`
      : "",
  };
}

const ChurchContext = createContext(withHelpers(EMPTY));

export function ChurchProvider({ children }) {
  const [info, setInfo] = useState(EMPTY);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        const { data, error } = await supabase
          .from("church_info")
          .select("*")
          .eq("id", 1)
          .maybeSingle();

        if (error) throw error;
        if (!data || !alive) return;

        const next = { ...EMPTY };
        Object.entries(data).forEach(([col, value]) => {
          const prop = toCamel(col);
          if (prop in EMPTY) next[prop] = value ?? "";
        });
        setInfo(next);
      } catch (error) {
        // The site still works with blank contact details if this fails.
        console.error("Could not load church info:", error);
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
  }, []);

  return (
    <ChurchContext.Provider value={withHelpers(info)}>
      {children}
    </ChurchContext.Provider>
  );
}

export function useChurch() {
  return useContext(ChurchContext);
}

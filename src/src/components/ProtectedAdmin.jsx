import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

// Admin code is only downloaded after the server confirms this account is an admin.
const Admin = lazy(() => import("../pages/Admin"));

function ProtectedAdmin() {
  const [status, setStatus] = useState("loading"); // loading | authorized | unauthorized

  useEffect(() => {
    let alive = true;

    const check = async () => {
      const { data } = await supabase.auth.getSession();

      if (!data.session) {
        if (alive) setStatus("unauthorized");
        return;
      }

      // The database itself answers "is this user an admin?" (public.is_admin()).
      // The real protection is Row Level Security; this just keeps non-admins
      // from ever seeing the admin screens.
      const { data: isAdmin, error } = await supabase.rpc("is_admin");

      if (!alive) return;

      if (!error && isAdmin === true) {
        setStatus("authorized");
      } else {
        await supabase.auth.signOut();
        setStatus("unauthorized");
      }
    };

    check().catch(() => alive && setStatus("unauthorized"));

    // If the session ends (logout in another tab, expired), leave the admin area.
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && alive) setStatus("unauthorized");
    });

    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (status === "loading") {
    return <p>Loading...</p>;
  }

  if (status === "unauthorized") {
    return <Navigate to="/admin-login" replace />;
  }

  return (
    <Suspense fallback={<p>Loading...</p>}>
      <Admin />
    </Suspense>
  );
}

export default ProtectedAdmin;

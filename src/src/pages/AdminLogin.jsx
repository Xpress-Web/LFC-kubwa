import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useChurch } from "../hooks/useChurchInfo";
import {
  getLoginLockout,
  recordLoginFailure,
  clearLoginFailures,
} from "../utils/security";

import "./AdminLogin.css";

function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const church = useChurch();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    const lockout = getLoginLockout();
    if (lockout.locked) {
      setError(
        `Too many failed attempts. Try again in ${lockout.waitSeconds} seconds.`
      );
      return;
    }

    setLoading(true);

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) throw signInError;

      clearLoginFailures();
      navigate("/admin", { replace: true });
    } catch (err) {
      console.error(err);
      recordLoginFailure();

      // Deliberately generic — never reveal whether the email exists,
      // whether it was the password that was wrong, etc. That kind of
      // detail helps an attacker enumerate valid admin accounts.
      setError("Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login">
      <div className="login-box">
        <h1>Admin Login</h1>
        <p>{church.tagline}</p>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Admin Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          {error && <p className="login-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminLogin;

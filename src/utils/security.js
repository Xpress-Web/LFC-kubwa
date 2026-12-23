// -----------------------------------------------------------------------
// Client-side validation / sanitization / rate-limiting helpers.
//
// IMPORTANT: this is a first line of defense, not the real security
// boundary — anyone can bypass client-side JS entirely. The real
// enforcement lives in the Row Level Security rules in supabase/schema.sql,
// which run inside the database regardless of what the browser sends. These
// helpers exist to (a) give users good error messages, (b) cut down on
// junk/oversized submissions, and (c) slow down casual abuse.
// -----------------------------------------------------------------------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Strip control characters and collapse excess whitespace/length. */
export function sanitizeText(value, maxLength = 2000) {
  if (typeof value !== "string") return "";

  return value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function isValidEmail(value) {
  return typeof value === "string" && EMAIL_RE.test(value.trim()) && value.length <= 200;
}

export function isValidName(value) {
  const trimmed = sanitizeText(value, 150);
  return trimmed.length >= 2 && trimmed.length <= 150;
}

export function isNonEmpty(value, maxLength = 3000) {
  const trimmed = sanitizeText(value, maxLength);
  return trimmed.length > 0;
}

/**
 * Very simple honeypot check for a hidden form field. Bots that fill in
 * every field will fill this one too; real users never see it (it's
 * visually hidden, not `type="hidden"`, so basic bots that skip hidden
 * inputs still get caught).
 */
export function isHoneypotTripped(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Cheap client-side rate limiter backed by localStorage. Not a substitute
 * for server-side throttling, but stops accidental double-submits and
 * unsophisticated scripted spam. Returns { allowed, waitSeconds }.
 */
export function checkRateLimit(key, { maxAttempts = 5, windowMs = 10 * 60 * 1000 } = {}) {
  try {
    const now = Date.now();
    const raw = window.localStorage.getItem(key);
    const attempts = raw ? JSON.parse(raw) : [];
    const recent = attempts.filter((t) => now - t < windowMs);

    if (recent.length >= maxAttempts) {
      const waitSeconds = Math.ceil((windowMs - (now - recent[0])) / 1000);
      return { allowed: false, waitSeconds };
    }

    recent.push(now);
    window.localStorage.setItem(key, JSON.stringify(recent));
    return { allowed: true, waitSeconds: 0 };
  } catch {
    // localStorage unavailable (private browsing, etc.) — fail open so a
    // legitimate user is never blocked because of storage quirks.
    return { allowed: true, waitSeconds: 0 };
  }
}

/** Login-specific lockout with exponential backoff after repeated failures. */
const LOGIN_KEY = "lfc_login_attempts";

export function getLoginLockout() {
  try {
    const raw = window.localStorage.getItem(LOGIN_KEY);
    if (!raw) return { locked: false, waitSeconds: 0 };

    const { count, lastAttempt } = JSON.parse(raw);
    if (!count || count < 5) return { locked: false, waitSeconds: 0 };

    // Backoff: 30s, 60s, 120s, ... capped at 15 minutes.
    const backoffMs = Math.min(30_000 * 2 ** (count - 5), 15 * 60 * 1000);
    const elapsed = Date.now() - lastAttempt;

    if (elapsed >= backoffMs) return { locked: false, waitSeconds: 0 };

    return { locked: true, waitSeconds: Math.ceil((backoffMs - elapsed) / 1000) };
  } catch {
    return { locked: false, waitSeconds: 0 };
  }
}

export function recordLoginFailure() {
  try {
    const raw = window.localStorage.getItem(LOGIN_KEY);
    const prev = raw ? JSON.parse(raw) : { count: 0 };
    window.localStorage.setItem(
      LOGIN_KEY,
      JSON.stringify({ count: (prev.count || 0) + 1, lastAttempt: Date.now() })
    );
  } catch {
    /* ignore */
  }
}

export function clearLoginFailures() {
  try {
    window.localStorage.removeItem(LOGIN_KEY);
  } catch {
    /* ignore */
  }
}


/**
 * Only allow http(s) URLs (and mailto/tel where asked) into href/src.
 * Blocks javascript:, data:, vbscript: etc. Returns "" if unsafe.
 */
export function safeUrl(value, { allowMailTel = false } = {}) {
  if (typeof value !== "string") return "";
  const v = value.trim();
  if (!v) return "";
  try {
    const u = new URL(v, window.location.origin);
    const ok = ["http:", "https:", ...(allowMailTel ? ["mailto:", "tel:"] : [])];
    return ok.includes(u.protocol) ? v : "";
  } catch {
    return "";
  }
}

/** Best-effort audio MIME type from any file URL so browsers pick the right decoder. */
export function audioMimeFromUrl(url) {
  const clean = decodeURIComponent(String(url || "")).split("?")[0].toLowerCase();
  if (clean.endsWith(".m4a") || clean.endsWith(".mp4")) return "audio/mp4";
  if (clean.endsWith(".aac")) return "audio/aac";
  if (clean.endsWith(".wav")) return "audio/wav";
  if (clean.endsWith(".ogg")) return "audio/ogg";
  if (clean.endsWith(".webm")) return "audio/webm";
  return "audio/mpeg";
}

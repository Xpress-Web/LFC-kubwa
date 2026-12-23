# Security

## Where the protection really is

The browser only holds the Supabase **anon (public) key**. That key is designed to be
visible. Protection comes from **Row Level Security (RLS)** inside the database
(`supabase/schema.sql`), which Postgres enforces no matter what any browser sends.

| Who | Can do |
|---|---|
| Visitor (not logged in) | Read published content (approved testimonies, published announcements). **Insert only** a prayer request, giving notice or contact message. Cannot read, edit or delete anything else. |
| Logged-in non-admin | Same as a visitor. Signing up is disabled; being logged in grants nothing. |
| Admin (row in `admins` table) | Read/write everything and upload/delete files. |

## Controls

- **Row Level Security** on every table; table privileges are revoked and then granted only as needed.
- **Server-side admin check**: `public.is_admin()` runs in the database. The admin screens are lazy-loaded only after it returns true.
- **Field tampering blocked**: visitors can write only specific columns (`is_read`, `created_at`, `ip_hash` are not writable); a trigger stops `id` and `created_at` from changing on update; check constraints limit lengths and allowed values.
- **Input validation**: client checks for friendly errors, plus database CHECK constraints (email format, lengths, status values, amount range).
- **XSS**: React escapes all text; every link/image URL passes `safeUrl()` and the database refuses anything that is not `http(s)://` (blocks `javascript:` and `data:`).
- **Parameterized queries**: the app uses the Supabase client (PostgREST), never string-built SQL.
- **Password hashing**: Supabase Auth stores passwords with bcrypt. Login is rate-limited by Supabase Auth and by a client back-off.
- **Form spam**: honeypot field + database trigger limiting submissions per visitor IP (IPs are stored only as SHA-256 hashes).
- **File uploads**: admin only; buckets restrict MIME types and size; filenames are sanitised with random suffixes; images are re-encoded in the browser.
- **YouTube sync**: runs in a Supabase Edge Function that only the admin (checked with `is_admin()`) or the scheduler (secret header) can call. The service-role key stays inside Supabase and is never in the website code. Only 11-character video ids are used to build embed addresses, and video frames are limited to `youtube-nocookie.com` by the CSP.
- **Headers / HTTPS**: HSTS, CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP (`public/_headers`, `vercel.json`).
- **Secrets**: no secrets in the code; `.env` is git-ignored; CI runs secret scanning and `npm audit`.
- **Dependencies**: `npm audit` reports 0 known vulnerabilities; Dependabot is configured.

## If a key was ever committed to git

Rotate it in Supabase (Project Settings → API) and, if the history is public, purge it
(`git filter-repo`). The anon key alone is low risk because of RLS, but the **service_role
key must never be committed or placed in this project**.

## Recommended extras

- Enable CAPTCHA for Auth (Authentication → Attack Protection) for stronger bot protection on login.
- Turn on MFA for the admin account.
- Keep Supabase backups enabled.

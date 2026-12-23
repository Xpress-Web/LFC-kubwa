# Living Faith Church Website

React + Vite front end on **Supabase** (Postgres database, Auth, file Storage).
Nothing is hardcoded: church name, address, phone, email, bank details, sermons,
events, books, gallery, testimonies, announcements and prayer points all live in
the database and are edited from the Admin panel at `/admin`.

## 1. Set up Supabase (once)

1. Create a project at <https://supabase.com>.
2. **SQL Editor** → paste all of `supabase/schema.sql` → Run.
   (Safe to run again. It creates the tables, security rules, indexes and storage folders.)
3. *Optional:* run `supabase/seed.sql` to start with the church's current contact
   details, events, testimonies and books. All of it is editable in the Admin panel.
4. **Authentication → Users → Add user** (tick *Auto Confirm User*): this is the admin login.
5. Put that email into `supabase/make-admin.sql` and run it. Only people listed in the
   `admins` table can change anything.
6. **Authentication → Sign In / Providers → Email**: turn **off** "Allow new users to sign up"
   and set minimum password length to **10**. (If your plan has it, also turn on leaked-password protection.)
7. **Authentication → URL Configuration**: set Site URL to your real website address.
8. **Project Settings → API**: copy the *Project URL* and the **anon / public** key.

## YouTube sermons (latest videos appear automatically)

The site can copy the newest videos from the church's YouTube channel into **Sermons**.
Visitors see a thumbnail and press play (the video loads from YouTube only then).
Anything you pasted by hand as a YouTube link also gets the same player.

1. Admin → **Church Information** → **YouTube Channel Link** → paste the channel link
   (like `https://www.youtube.com/@yourchannel` or `https://www.youtube.com/channel/UC...`) → **Save Changes**.
2. Install the [Supabase CLI](https://supabase.com/docs/guides/cli), then in this folder:
   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase functions deploy sync-youtube
   supabase secrets set SYNC_SECRET=any-long-random-text-at-least-16-characters
   ```
3. Admin → **Sermons** → **Sync from YouTube**. New videos are added, newest first.
4. *Optional, fully automatic:* enable the `pg_cron` and `pg_net` extensions, then run
   `supabase/schedule-sync.sql` (fill in the three placeholders) to check every 6 hours.

Notes: only the 15 newest videos are read each time; videos already imported are never
overwritten, so you can edit a title or choose **Show on website → No, hide it** for videos
that are not sermons. Until you deploy the function, a channel link containing `/channel/UC...`
still makes the Sermons page show YouTube's own "latest uploads" player when no sermons exist yet.

## 2. Run locally

```bash
cp .env.example .env     # then fill in the two Supabase values
npm install
npm run dev
```

## 3. Deploy

Build command `npm run build`, output folder `dist`.
Add the same variables from `.env.example` in the host's **Environment Variables**
screen (Vercel / Netlify / Cloudflare Pages). Never use the `service_role` key.
`vercel.json` and `public/_headers` already add HTTPS enforcement, security headers and
page routing.

## 4. Using the Admin panel

| You want to… | Do this |
|---|---|
| Add a sermon with video, audio or a YouTube link | Admin → Sermons → Add |
| Upload photos | Admin → Gallery / Events / e-Books (covers) |
| Approve a testimony | Admin → Testimonies → set status to *Approved* |
| Change phone, address, bank details, social links | Admin → Church Information → **Save Changes** |
| Read prayer requests, messages, giving notices | Admin → Prayer Requests / Contact Messages / Giving Records |

Public pages show an uploaded item as soon as it is saved.

## Limits to know about

- **Free Supabase plan: 50 MB per uploaded file.** For a longer sermon video either upgrade
  to Pro (then raise `VITE_MAX_VIDEO_MB` / `VITE_MAX_AUDIO_MB` and the Storage upload limit
  in Dashboard → Storage → Settings) or paste a YouTube link instead.
- **Free projects pause after 7 days with no activity.** For a live church site, use the
  Pro plan or set up a weekly ping.
- Back up the database from Dashboard → Database → Backups before big changes.

## Developer commands

```bash
npm run lint     # code check
npm test         # 24 automated tests (pages, admin panel, forms)
npm run build    # production build
npm run audit    # dependency vulnerability scan
```

See `SECURITY.md` for how the site is protected.

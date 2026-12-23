-- =====================================================================
-- Living Faith Church website — Supabase schema
-- Run this whole file ONCE in: Supabase Dashboard -> SQL Editor -> New query.
-- It is safe to re-run (idempotent).
-- =====================================================================

-- ---------- 1. ADMINS ------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

-- Server-side truth for "is this person an admin?" (cannot be faked by the client)
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "admins read own row" on public.admins;
create policy "admins read own row" on public.admins
  for select to authenticated using (user_id = auth.uid());
-- No insert/update/delete policy: admins can only be added from the SQL editor.

-- ---------- 2. HELPERS ----------------------------------------------
create or replace function public.is_http_url(v text)
returns boolean
language sql immutable
as $$ select v is null or v = '' or v ~* '^https?://[^[:space:]]+$'; $$;

-- Stops field tampering on update: id and created_at can never change.
create or replace function public.protect_row()
returns trigger
language plpgsql
as $$
begin
  new.id := old.id;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

-- Runs before every public form submission: fixes server-side fields, hashes the
-- visitor IP (never stored raw) and rate-limits per IP per table.
create or replace function public.guard_public_insert()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  hdr    json;
  ip     text;
  recent int;
  max_per_10min int := coalesce(nullif(tg_argv[0], '')::int, 5);
begin
  begin
    hdr := current_setting('request.headers', true)::json;
  exception when others then
    hdr := null;
  end;

  ip := nullif(trim(split_part(coalesce(hdr->>'x-forwarded-for', hdr->>'cf-connecting-ip', ''), ',', 1)), '');

  new.created_at := now();

  if ip is not null then
    new.ip_hash := encode(sha256(convert_to(ip, 'UTF8')), 'hex');
    execute format(
      'select count(*) from public.%I where ip_hash = $1 and created_at > now() - interval ''10 minutes''',
      tg_table_name
    ) into recent using new.ip_hash;

    if recent >= max_per_10min then
      raise exception 'Too many submissions. Please try again in a few minutes.'
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

-- ---------- 3. CONTENT TABLES (admin writes, public reads) -----------

create table if not exists public.sermons (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 200),
  preacher   text check (char_length(preacher) <= 150),
  date       text check (char_length(date) <= 100),
  type       text not null default 'Video' check (type in ('Video','Audio','Text')),
  video      text check (public.is_http_url(video)),
  audio      text check (public.is_http_url(audio)),
  link       text check (public.is_http_url(link)),
  image      text check (public.is_http_url(image)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 200),
  date        text check (char_length(date) <= 100),
  time        text check (char_length(time) <= 100),
  location    text check (char_length(location) <= 200),
  description text check (char_length(description) <= 3000),
  image       text check (public.is_http_url(image)),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.books (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 1 and 200),
  author        text check (char_length(author) <= 150),
  type          text not null default 'e-Book' check (char_length(type) <= 40),
  cover         text check (public.is_http_url(cover)),
  file          text check (public.is_http_url(file)),
  read_link     text check (public.is_http_url(read_link)),
  download_link text check (public.is_http_url(download_link)),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.gallery (
  id         uuid primary key default gen_random_uuid(),
  title      text check (char_length(title) <= 200),
  category   text not null default 'Events' check (category in ('Worship','Fellowship','Events')),
  image      text not null check (image <> '' and public.is_http_url(image)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.testimonies (
  id         uuid primary key default gen_random_uuid(),
  name       text check (char_length(name) <= 150),
  title      text not null check (char_length(title) between 1 and 200),
  message    text check (char_length(message) <= 6000),
  image      text check (public.is_http_url(image)),
  status     text not null default 'Pending' check (status in ('Pending','Approved','Rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 200),
  message    text check (char_length(message) <= 3000),
  image      text check (public.is_http_url(image)),
  status     text not null default 'Published' check (status in ('Published','Draft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.prayer_points (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 200),
  message    text check (char_length(message) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Single-row settings table (id is always 1)
create table if not exists public.church_info (
  id             smallint primary key default 1 check (id = 1),
  church_name    text not null default '' check (char_length(church_name) <= 150),
  branch         text not null default '' check (char_length(branch) <= 150),
  address        text not null default '' check (char_length(address) <= 300),
  phone          text not null default '' check (char_length(phone) <= 40),
  email          text not null default '' check (char_length(email) <= 200),
  bank_name      text not null default '' check (char_length(bank_name) <= 100),
  account_name   text not null default '' check (char_length(account_name) <= 150),
  account_number text not null default '' check (char_length(account_number) <= 30),
  facebook_url   text not null default '' check (public.is_http_url(facebook_url)),
  youtube_url    text not null default '' check (public.is_http_url(youtube_url)),
  instagram_url  text not null default '' check (public.is_http_url(instagram_url)),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Private profile of the logged-in admin (one row per admin)
create table if not exists public.admin_profile (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  name       text not null default 'Administrator' check (char_length(name) <= 100),
  photo      text not null default '' check (char_length(photo) <= 200000),
  updated_at timestamptz not null default now()
);

-- ---------- 3b. YOUTUBE SYNC -----------------------------------------
-- Sermons can come from the church YouTube channel (see supabase/functions/sync-youtube).
alter table public.sermons
  add column if not exists source      text    not null default 'manual',
  add column if not exists external_id text,
  add column if not exists youtube_id  text,
  add column if not exists hidden      boolean not null default false;

alter table public.sermons drop constraint if exists sermons_source_check;
alter table public.sermons add  constraint sermons_source_check
  check (source in ('manual','youtube'));
alter table public.sermons drop constraint if exists sermons_youtube_id_check;
alter table public.sermons add  constraint sermons_youtube_id_check
  check (youtube_id is null or youtube_id ~ '^[A-Za-z0-9_-]{11}$');

-- A video can only be imported once (null external_id = manual sermon, always allowed)
create unique index if not exists sermons_source_external_idx
  on public.sermons (source, external_id);

alter table public.church_info
  add column if not exists youtube_channel_id text not null default '';
alter table public.church_info drop constraint if exists church_info_channel_id_check;
alter table public.church_info add  constraint church_info_channel_id_check
  check (youtube_channel_id = '' or youtube_channel_id ~ '^UC[A-Za-z0-9_-]{22}$');

-- ---------- 3c. HOME PAGE SLIDES --------------------------------------
-- The scrolling banner at the top of the home page. Edited in Admin -> Home Slides.
create table if not exists public.hero_slides (
  id           uuid primary key default gen_random_uuid(),
  label        text not null default '' check (char_length(label) <= 100),
  title        text not null check (char_length(title) between 1 and 150),
  text         text not null default '' check (char_length(text) <= 300),
  button_label text not null default '' check (char_length(button_label) <= 40),
  button_link  text not null default '' check (
                 button_link = ''
                 or button_link ~ '^/[A-Za-z0-9/_-]*$'      -- a page on this site, e.g. /sermons
                 or public.is_http_url(button_link)),       -- or a normal web link
  image        text check (public.is_http_url(image)),
  position     integer not null default 0 check (position between 0 and 1000),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists hero_slides_order_idx on public.hero_slides (active, position, created_at);

-- ---------- 4. PUBLIC SUBMISSIONS (public inserts, only admin reads) --

create table if not exists public.prayer_requests (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 150),
  contact    text check (char_length(contact) <= 200),
  message    text not null check (char_length(message) between 1 and 3000),
  ip_hash    text,
  created_at timestamptz not null default now()
);

create table if not exists public.giving (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 150),
  type       text not null default 'Tithe' check (type in ('Tithe','Offering','Thanksgiving','Other')),
  amount     numeric(14,2) check (amount is null or (amount >= 0 and amount <= 1000000000)),
  ip_hash    text,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 150),
  email      text not null check (email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' and char_length(email) <= 200),
  subject    text check (char_length(subject) <= 200),
  message    text not null check (char_length(message) between 1 and 3000),
  is_read    boolean not null default false,
  ip_hash    text,
  created_at timestamptz not null default now()
);

-- ---------- 5. INDEXES -----------------------------------------------
create index if not exists sermons_created_idx       on public.sermons (created_at desc);
create index if not exists events_created_idx        on public.events (created_at);
create index if not exists books_created_idx         on public.books (created_at desc);
create index if not exists gallery_created_idx       on public.gallery (created_at desc);
create index if not exists testimonies_status_idx    on public.testimonies (status, created_at desc);
create index if not exists announcements_status_idx  on public.announcements (status, created_at desc);
create index if not exists prayer_points_created_idx on public.prayer_points (created_at desc);
create index if not exists prayer_requests_ip_idx    on public.prayer_requests (ip_hash, created_at desc);
create index if not exists giving_ip_idx             on public.giving (ip_hash, created_at desc);
create index if not exists contact_messages_ip_idx   on public.contact_messages (ip_hash, created_at desc);

-- ---------- 6. TRIGGERS ----------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['sermons','events','books','gallery','testimonies','announcements','prayer_points','hero_slides']
  loop
    execute format('drop trigger if exists protect_row on public.%I', t);
    execute format('create trigger protect_row before update on public.%I for each row execute function public.protect_row()', t);
  end loop;
end $$;

create or replace function public.protect_singletons()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists church_info_touch on public.church_info;
create trigger church_info_touch before update on public.church_info
  for each row execute function public.protect_singletons();
drop trigger if exists admin_profile_touch on public.admin_profile;
create trigger admin_profile_touch before update on public.admin_profile
  for each row execute function public.protect_singletons();

drop trigger if exists guard_insert on public.prayer_requests;
create trigger guard_insert before insert on public.prayer_requests
  for each row execute function public.guard_public_insert('3');
drop trigger if exists guard_insert on public.giving;
create trigger guard_insert before insert on public.giving
  for each row execute function public.guard_public_insert('5');
drop trigger if exists guard_insert on public.contact_messages;
create trigger guard_insert before insert on public.contact_messages
  for each row execute function public.guard_public_insert('5');

-- ---------- 7. ROW LEVEL SECURITY -----------------------------------
do $$
declare t text;
begin
  foreach t in array array['sermons','events','books','gallery','testimonies','announcements',
                           'prayer_points','hero_slides','church_info','admin_profile',
                           'prayer_requests','giving','contact_messages']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Public read (published content only)
do $$
declare t text;
begin
  foreach t in array array['events','books','gallery','prayer_points','church_info']
  loop
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

drop policy if exists "public read" on public.sermons;
drop policy if exists "public read visible" on public.sermons;
create policy "public read visible" on public.sermons
  for select to anon, authenticated using (hidden = false);

drop policy if exists "public read active" on public.hero_slides;
create policy "public read active" on public.hero_slides
  for select to anon, authenticated using (active = true);

drop policy if exists "public read approved" on public.testimonies;
create policy "public read approved" on public.testimonies
  for select to anon, authenticated using (status = 'Approved');

drop policy if exists "public read published" on public.announcements;
create policy "public read published" on public.announcements
  for select to anon, authenticated using (status = 'Published');

-- Admin full access to everything they manage
do $$
declare t text;
begin
  foreach t in array array['sermons','events','books','gallery','testimonies','announcements',
                           'prayer_points','hero_slides','church_info','prayer_requests','giving','contact_messages']
  loop
    execute format('drop policy if exists "admin all" on public.%I', t);
    execute format('create policy "admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

drop policy if exists "admin own profile" on public.admin_profile;
create policy "admin own profile" on public.admin_profile
  for all to authenticated
  using (public.is_admin() and user_id = auth.uid())
  with check (public.is_admin() and user_id = auth.uid());

-- Visitors may only CREATE submissions (never read, edit or delete them)
do $$
declare t text;
begin
  foreach t in array array['prayer_requests','giving','contact_messages']
  loop
    execute format('drop policy if exists "public submit" on public.%I', t);
    execute format('create policy "public submit" on public.%I for insert to anon, authenticated with check (true)', t);
  end loop;
end $$;

-- ---------- 8. GRANTS (least privilege; RLS still applies on top) ----
revoke all on all tables in schema public from anon, authenticated;

grant select on public.sermons, public.events, public.books, public.gallery,
                public.testimonies, public.announcements, public.prayer_points,
                public.hero_slides, public.church_info to anon, authenticated;

-- Only these columns can be written by a visitor — is_read / ip_hash / created_at cannot.
grant insert (name, contact, message)          on public.prayer_requests to anon, authenticated;
grant insert (name, type, amount)              on public.giving          to anon, authenticated;
grant insert (name, email, subject, message)   on public.contact_messages to anon, authenticated;

-- Logged-in admins: RLS decides (is_admin()); table privileges just allow the attempt.
grant select, insert, update, delete on
  public.sermons, public.events, public.books, public.gallery, public.testimonies,
  public.announcements, public.prayer_points, public.hero_slides, public.church_info, public.admin_profile,
  public.prayer_requests, public.giving, public.contact_messages
to authenticated;
grant select on public.admins to authenticated;

-- ---------- 9. STORAGE (images / audio / video / PDFs) ---------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('church-images','church-images', true,   5*1024*1024, array['image/jpeg','image/png','image/webp','image/gif']),
  ('church-audio', 'church-audio',  true, 100*1024*1024, array['audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/x-wav','audio/ogg','audio/webm']),
  ('church-video', 'church-video',  true, 200*1024*1024, array['video/mp4','video/webm','video/quicktime']),
  ('church-docs',  'church-docs',   true,  25*1024*1024, array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Files are served through public URLs (no policy needed). Visitors get NO
-- policy, so they cannot list, upload, replace or delete anything.
drop policy if exists "admin manage church files" on storage.objects;
create policy "admin manage church files" on storage.objects
  for all to authenticated
  using      (bucket_id in ('church-images','church-audio','church-video','church-docs') and public.is_admin())
  with check (bucket_id in ('church-images','church-audio','church-video','church-docs') and public.is_admin());

-- ---------- 10. REALTIME (public pages update live) ------------------
do $$
declare t text;
begin
  foreach t in array array['sermons','events','books','gallery','testimonies','announcements',
                           'prayer_points','hero_slides','church_info','prayer_requests','giving','contact_messages']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
-- Make an existing Supabase Auth user the website admin.
-- 1) Dashboard -> Authentication -> Users -> "Add user" (tick "Auto Confirm User").
-- 2) Put that user's email below and run this in the SQL Editor.
insert into public.admins (user_id)
select id from auth.users where email = 'jessamineabraham53@gmail.com


'
on conflict do nothing;

-- Check it worked (should return 1 row):
select u.email from public.admins a join auth.users u on u.id = a.user_id;

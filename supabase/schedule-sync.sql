-- OPTIONAL: automatically check YouTube for new sermons every 6 hours.
-- Do this AFTER deploying the function (see README, "YouTube sermons").
--
-- 1) Dashboard -> Database -> Extensions: enable  pg_cron  and  pg_net
-- 2) Replace the three placeholders below, then run in the SQL Editor.
--    PROJECT_REF = the part before .supabase.co in your project URL
--    ANON_KEY    = your anon/public key
--    SECRET      = the same value you set with: supabase secrets set SYNC_SECRET=...

select cron.schedule(
  'sync-youtube-sermons',
  '0 */6 * * *',
  $$
  select net.http_post(
    url     := 'https://PROJECT_REF.supabase.co/functions/v1/sync-youtube',
    headers := jsonb_build_object(
                 'Content-Type',  'application/json',
                 'Authorization', 'Bearer ANON_KEY',
                 'x-sync-secret','V7#mQ9!xL2@pR8$kA1'
               ),
    body    := '{}'::jsonb
  );
  $$
);

-- To stop it later:  select cron.unschedule('sync-youtube-sermons');

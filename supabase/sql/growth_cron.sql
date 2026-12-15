-- Run once in the Supabase SQL editor after storing the secret:
--   select vault.create_secret('<same value as CRON_SECRET on Vercel>', 'cron_secret');
-- Hourly and daily calls to /api/cron/growth (Vercel Hobby runs daily crons only).
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('growth-hourly', '7 * * * *', $$
  select net.http_get(url := 'https://nomadlytravelcreators.vercel.app/api/cron/growth?run=hourly',
    headers := jsonb_build_object('authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')))
$$);
select cron.schedule('growth-daily', '23 3 * * *', $$
  select net.http_get(url := 'https://nomadlytravelcreators.vercel.app/api/cron/growth?run=daily',
    headers := jsonb_build_object('authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')))
$$);

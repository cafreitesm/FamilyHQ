-- ============================================================
-- Cron de Telegram (resúmenes de eventos)
--   · Diario  08:00 → eventos de hoy
--   · Lunes   08:00 → eventos de la semana
--
-- Requiere haber desplegado la función:
--   supabase functions deploy telegram-digest --no-verify-jwt
-- y el secreto:
--   supabase secrets set CRON_SECRET=<TU_SECRETO>
--
-- ⚠️ Horas en UTC. 08:00 en España = 06:00 UTC en verano (CEST) y 07:00 UTC
--    en invierno (CET). Ajusta la hora del cron al cambiar la hora, o usa la
--    UI de Supabase (Integrations → Cron), que permite elegir zona horaria.
-- ============================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Sustituye <SECRETO> por el mismo valor de CRON_SECRET.
-- Sustituye la URL si tu project-ref es distinto.

select cron.unschedule('telegram-daily')  where exists (select 1 from cron.job where jobname = 'telegram-daily');
select cron.unschedule('telegram-weekly') where exists (select 1 from cron.job where jobname = 'telegram-weekly');

select cron.schedule('telegram-daily', '0 6 * * *', $$
  select net.http_post(
    url := 'https://adutagjxgadhmvsvzcpj.supabase.co/functions/v1/telegram-digest?kind=daily&secret=013444',
    headers := '{"Content-Type":"application/json"}'::jsonb
  );
$$);

select cron.schedule('telegram-weekly', '0 6 * * 1', $$
  select net.http_post(
    url := 'https://adutagjxgadhmvsvzcpj.supabase.co/functions/v1/telegram-digest?kind=weekly&secret=013444',
    headers := '{"Content-Type":"application/json"}'::jsonb
  );
$$);

-- Ver / borrar trabajos:
--   select jobid, jobname, schedule, command from cron.job;
--   select cron.unschedule('telegram-daily');

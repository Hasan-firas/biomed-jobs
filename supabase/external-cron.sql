-- السحب التلقائي اليومي لوظائف القنوات — نفّذه مرة وحدة بـ Supabase > SQL Editor (بعد external-jobs.sql)

-- مكان خاص للمفتاح السري (ما ينقرا من الموقع)
create schema if not exists private;
create table if not exists private.settings (name text primary key, value text not null);
revoke all on schema private from public, anon, authenticated;

-- يولّد مفتاح عشوائي مرة وحدة
insert into private.settings (name, value)
values ('cron_key', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (name) do nothing;

-- إدخال الإعلانات المسحوبة: يقبل بس إذا المفتاح صحيح، ويتجاهل المكرر
create or replace function public.cron_import_external(rows jsonb, key text) returns int
language plpgsql security definer set search_path = public, private as $$
declare n int;
begin
  if key is null or key <> (select value from private.settings where name = 'cron_key') then
    raise exception 'not allowed';
  end if;
  insert into external_jobs (source, source_url, title, body, emails, phones, posted_at)
  select r->>'source', r->>'source_url', left(r->>'title', 200), left(r->>'body', 8000),
         coalesce(array(select jsonb_array_elements_text(r->'emails')), '{}'),
         coalesce(array(select jsonb_array_elements_text(r->'phones')), '{}'),
         (r->>'posted_at')::timestamptz
  from jsonb_array_elements(rows) r
  on conflict (source_url) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.cron_import_external(jsonb, text) from public;
grant execute on function public.cron_import_external(jsonb, text) to anon, authenticated;

-- انسخ القيمة اللي تطلع هنا، وحطها بـ Vercel كمتغير اسمه CRON_SECRET
select value as cron_secret from private.settings where name = 'cron_key';

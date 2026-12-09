-- ========== تنبيهات الوظائف الجديدة للمتقدمين ==========
-- country = وظائف دولتي فقط، all = كل الدول، off = إيقاف
alter table public.profiles add column if not exists job_alerts text not null default 'country'
  check (job_alerts in ('country','all','off'));
grant update (full_name, phone, country, degree, experience_years, specialty, sub_specialty, job_alerts) on public.profiles to authenticated;

-- من يستحق التنبيه لوظيفة معيّنة
create or replace function public.job_alert_users(jid bigint) returns setof uuid
language sql stable security definer set search_path = public as $$
  select p.id from profiles p, jobs j
  where j.id = jid and p.role = 'applicant'
    and (p.job_alerts = 'all' or (p.job_alerts = 'country' and p.country = j.country));
$$;

-- إشعار داخل الموقع عند نشر أي وظيفة
create or replace function public.notify_new_job() returns trigger
language plpgsql security definer set search_path = public as $$
declare cn text;
begin
  if new.is_open then
    select name into cn from companies where id = new.company_id;
    insert into notifications (user_id, title, body, link)
    select u, '🆕 وظيفة جديدة: ' || new.title,
           cn || ' · ' || new.country || coalesce(' - ' || new.city, '') || coalesce(E'\n' || new.specialty, ''),
           '/jobs/' || new.id
    from job_alert_users(new.id) u;
  end if;
  return new;
end $$;
drop trigger if exists on_new_job on public.jobs;
create trigger on_new_job after insert on public.jobs for each row execute function public.notify_new_job();

-- أجهزة المستحقين (تستدعيها الشركة صاحبة الوظيفة فقط)
create or replace function public.new_job_push_targets(jid bigint)
returns table (endpoint text, p256dh text, auth text)
language sql stable security definer set search_path = public as $$
  select s.endpoint, s.p256dh, s.auth from push_subscriptions s
  where s.user_id in (select job_alert_users(jid))
    and exists (select 1 from jobs where id = jid and company_id = auth.uid());
$$;
grant execute on function public.new_job_push_targets(bigint) to authenticated;

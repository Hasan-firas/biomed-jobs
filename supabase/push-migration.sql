-- إذا نفّذت schema.sql قبل إضافة الإشعارات، نفّذ هذا الجزء فقط
-- ========== إشعارات الهاتف (Web Push) ==========
create table public.push_subscriptions (
  id bigserial primary key,
  user_id uuid not null references public.profiles on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table push_subscriptions enable row level security;
create policy "own subs" on push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- الشركة تجيب أجهزة المتقدم فقط إذا كان متقدماً على وظيفتها
create or replace function public.push_targets(app_id bigint)
returns table (endpoint text, p256dh text, auth text)
language sql stable security definer set search_path = public as $$
  select s.endpoint, s.p256dh, s.auth from push_subscriptions s
  join applications a on a.applicant_id = s.user_id
  join jobs j on j.id = a.job_id
  where a.id = app_id and j.company_id = auth.uid();
$$;

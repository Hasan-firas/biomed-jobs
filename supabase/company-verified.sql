-- إشعار الشركة عند توثيق حسابها — نفّذ هذا الملف مرة وحدة بـ Supabase > SQL Editor

-- 1) إشعار داخل الموقع (يشتغل تلقائياً حتى لو انوثّقت من لوحة Supabase)
create or replace function public.notify_company_verified() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.verified and not coalesce(old.verified, false) then
    insert into notifications (user_id, title, body, link) values (
      new.id, '🎉 مبروك! تم توثيق حسابكم',
      'تم توثيق حساب ' || new.name || ' في منصة وظائف الهندسة الطبية. تگدرون هسه تنشرون وظايفكم ببلاش.',
      '/company');
  end if;
  return new;
end $$;

drop trigger if exists on_company_verified on public.companies;
create trigger on_company_verified after update of verified on public.companies
  for each row execute function public.notify_company_verified();

-- 2) أجهزة الشركة لإشعار الهاتف (للأدمن فقط)
create or replace function public.company_push_targets(cid uuid)
returns table (endpoint text, p256dh text, auth text)
language sql stable security definer set search_path = public as $$
  select s.endpoint, s.p256dh, s.auth from push_subscriptions s
  where s.user_id = cid and is_admin();
$$;
revoke all on function public.company_push_targets(uuid) from public, anon;
grant execute on function public.company_push_targets(uuid) to authenticated;

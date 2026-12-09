-- صلاحيات الجداول (مشاريع Supabase الجديدة لا تعطيها تلقائياً)
grant usage on schema public to anon, authenticated;
grant select on public.companies, public.jobs to anon;
grant select on public.profiles, public.companies, public.jobs, public.applications, public.notifications to authenticated;
grant insert, update, delete on public.jobs to authenticated;
grant insert on public.applications to authenticated;
grant update (status) on public.applications to authenticated;
grant update (full_name, phone, country, degree, experience_years, specialty) on public.profiles to authenticated;
grant update (name, country, city, website, contact_email, receive_mode) on public.companies to authenticated;
grant update (read) on public.notifications to authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_admin(), public.is_verified_company(), public.admin_set_verified(uuid, boolean), public.push_targets(bigint) to authenticated;

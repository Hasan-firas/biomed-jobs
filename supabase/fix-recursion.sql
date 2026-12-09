-- إصلاح "infinite recursion" بين سياسات profiles و applications
-- الفكرة: الفحوصات المتقاطعة تمر عبر دوال security definer فلا تستدعي السياسات مرة ثانية

create or replace function public.is_applicant() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'applicant');
$$;

create or replace function public.owns_job(jid bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from jobs where id = jid and company_id = auth.uid());
$$;

create or replace function public.job_is_open(jid bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from jobs where id = jid and is_open);
$$;

create or replace function public.company_sees_profile(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from applications a join jobs j on j.id = a.job_id
                 where a.applicant_id = pid and j.company_id = auth.uid());
$$;

create or replace function public.company_can_read_cv(path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from applications a join jobs j on j.id = a.job_id
                 where a.cv_path = path and j.company_id = auth.uid());
$$;

grant execute on function public.is_applicant(), public.owns_job(bigint), public.job_is_open(bigint),
  public.company_sees_profile(uuid), public.company_can_read_cv(text) to authenticated;

drop policy if exists "company sees its applicants" on public.profiles;
create policy "company sees its applicants" on public.profiles for select using (public.company_sees_profile(id));

drop policy if exists "applicant applies" on public.applications;
create policy "applicant applies" on public.applications for insert with check (
  applicant_id = auth.uid() and public.is_applicant() and public.job_is_open(job_id));

drop policy if exists "view applications" on public.applications;
create policy "view applications" on public.applications for select using (
  applicant_id = auth.uid() or public.owns_job(job_id));

drop policy if exists "company updates status" on public.applications;
create policy "company updates status" on public.applications for update using (public.owns_job(job_id));

drop policy if exists "read cv" on storage.objects;
create policy "read cv" on storage.objects for select to authenticated using (
  bucket_id = 'cvs' and ((storage.foldername(name))[1] = auth.uid()::text or public.company_can_read_cv(name)));

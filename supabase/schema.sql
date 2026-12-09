-- وظائف الهندسة الطبية — نفّذ هذا الملف كاملاً في Supabase > SQL Editor

-- ========== الجداول ==========
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'applicant' check (role in ('applicant','company','admin')),
  email text,
  full_name text,
  phone text,
  country text,
  degree text,            -- دبلوم / بكالوريوس / ماجستير / دكتوراه
  experience_years int not null default 0,
  specialty text,         -- أجهزة تصوير، مختبرات، صيانة، مبيعات...
  created_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key references public.profiles on delete cascade,
  name text not null,
  country text,
  city text,
  website text,
  contact_email text,
  receive_mode text not null default 'site' check (receive_mode in ('site','email','both')),
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.jobs (
  id bigserial primary key,
  company_id uuid not null references public.companies on delete cascade,
  title text not null,
  country text not null,
  city text,
  specialty text,
  degree text,
  min_experience int not null default 0,
  job_type text,          -- دوام كامل / جزئي / عقد
  description text not null,
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.applications (
  id bigserial primary key,
  job_id bigint not null references public.jobs on delete cascade,
  applicant_id uuid not null references public.profiles on delete cascade,
  cv_path text not null,
  cover_letter text,
  status text not null default 'new' check (status in ('new','shortlisted','interview','rejected','hired')),
  created_at timestamptz not null default now(),
  unique (job_id, applicant_id)
);

create table public.notifications (
  id bigserial primary key,
  user_id uuid not null references public.profiles on delete cascade,
  title text not null,
  body text,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ========== دوال مساعدة ==========
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_verified_company() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from companies where id = auth.uid() and verified);
$$;

-- عند التسجيل: إنشاء ملف المستخدم (لا يمكن لأحد أن يسجّل كأدمن)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text := case when new.raw_user_meta_data->>'role' = 'company' then 'company' else 'applicant' end;
begin
  insert into profiles (id, role, email, full_name, country, phone)
  values (new.id, r, new.email, new.raw_user_meta_data->>'full_name',
          new.raw_user_meta_data->>'country', new.raw_user_meta_data->>'phone');
  if r = 'company' then
    insert into companies (id, name, country, contact_email)
    values (new.id, coalesce(new.raw_user_meta_data->>'company_name', 'شركة'),
            new.raw_user_meta_data->>'country', new.email);
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- عند تغيير حالة الطلب: إشعار للمتقدم
create or replace function public.notify_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare jt text; cn text;
begin
  if new.status is distinct from old.status and new.status in ('interview','shortlisted','hired','rejected') then
    select j.title, c.name into jt, cn from jobs j join companies c on c.id = j.company_id where j.id = new.job_id;
    insert into notifications (user_id, title, body, link) values (
      new.applicant_id,
      case new.status
        when 'interview' then '🎉 تمت الموافقة على مقابلتك'
        when 'shortlisted' then 'تم ترشيحك مبدئياً'
        when 'hired' then '🎉 تم قبولك في الوظيفة'
        else 'تحديث على طلبك' end,
      cn || ' — ' || jt,
      '/me');
  end if;
  return new;
end $$;
create trigger on_application_status after update on public.applications
  for each row execute function public.notify_status_change();

-- توثيق الشركات (للأدمن فقط)
create or replace function public.admin_set_verified(cid uuid, v boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  update companies set verified = v where id = cid;
end $$;

-- ========== الصلاحيات (RLS) ==========
alter table profiles enable row level security;
alter table companies enable row level security;
alter table jobs enable row level security;
alter table applications enable row level security;
alter table notifications enable row level security;

-- تقييد الأعمدة القابلة للتعديل (لا يمكن تغيير role أو verified)
revoke update on profiles, companies, applications from authenticated, anon;
grant update (full_name, phone, country, degree, experience_years, specialty) on profiles to authenticated;
grant update (name, country, city, website, contact_email, receive_mode) on companies to authenticated;
grant update (status) on applications to authenticated;

create policy "own profile" on profiles for select using (id = auth.uid() or is_admin());
create policy "company sees its applicants" on profiles for select using (
  exists (select 1 from applications a join jobs j on j.id = a.job_id
          where a.applicant_id = profiles.id and j.company_id = auth.uid()));
create policy "update own profile" on profiles for update using (id = auth.uid());

create policy "view companies" on companies for select using (verified or id = auth.uid() or is_admin());
create policy "update own company" on companies for update using (id = auth.uid());

create policy "view jobs" on jobs for select using (
  (is_open and exists (select 1 from companies c where c.id = company_id and c.verified))
  or company_id = auth.uid() or is_admin());
create policy "verified company inserts jobs" on jobs for insert with check (company_id = auth.uid() and is_verified_company());
create policy "company updates own jobs" on jobs for update using (company_id = auth.uid());
create policy "company/admin deletes jobs" on jobs for delete using (company_id = auth.uid() or is_admin());

create policy "applicant applies" on applications for insert with check (
  applicant_id = auth.uid()
  and exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'applicant')
  and exists (select 1 from jobs j where j.id = job_id and j.is_open));
create policy "view applications" on applications for select using (
  applicant_id = auth.uid()
  or exists (select 1 from jobs j where j.id = job_id and j.company_id = auth.uid()));
create policy "company updates status" on applications for update using (
  exists (select 1 from jobs j where j.id = job_id and j.company_id = auth.uid()));

create policy "own notifications" on notifications for select using (user_id = auth.uid());
create policy "mark read" on notifications for update using (user_id = auth.uid());

-- ========== تخزين السيفيات (PDF فقط، 5MB) ==========
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 5242880, array['application/pdf']);

create policy "upload own cv" on storage.objects for insert to authenticated with check (
  bucket_id = 'cvs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "read cv" on storage.objects for select to authenticated using (
  bucket_id = 'cvs' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.applications a join public.jobs j on j.id = a.job_id
               where a.cv_path = storage.objects.name and j.company_id = auth.uid())));

-- لتحويل حسابك إلى أدمن بعد التسجيل:
-- update profiles set role = 'admin' where email = 'you@example.com';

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

-- تفاصيل المقابلة + هاتف الشركة
alter table public.applications add column if not exists interview_details text;
alter table public.companies add column if not exists phone text;
update public.companies c set phone = p.phone from public.profiles p where p.id = c.id and c.phone is null;

grant update (status, interview_details) on public.applications to authenticated;
grant update (name, country, city, website, contact_email, receive_mode, phone) on public.companies to authenticated;

-- الإشعار يحمل تفاصيل المقابلة
create or replace function public.notify_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare jt text; cn text;
begin
  if new.status is distinct from old.status and new.status in ('interview','shortlisted','hired','rejected') then
    select j.title, c.name into jt, cn from jobs j join companies c on c.id = j.company_id where j.id = new.job_id;
    insert into notifications (user_id, title, body, link) values (
      new.applicant_id,
      case new.status
        when 'interview' then '🎉 تمت الموافقة على مقابلتك'
        when 'shortlisted' then 'تم ترشيحك مبدئياً'
        when 'hired' then '🎉 تم قبولك في الوظيفة'
        else 'تحديث على طلبك' end,
      cn || ' — ' || jt || case when new.status = 'interview' and new.interview_details is not null
                                then E'\n' || new.interview_details else '' end,
      '/me');
  end if;
  return new;
end $$;

-- ========== المحادثة بين الشركة والمتقدم (بعد الموافقة على المقابلة) ==========
create table if not exists public.messages (
  id bigserial primary key,
  application_id bigint not null references public.applications on delete cascade,
  sender_id uuid not null references public.profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists messages_app_idx on public.messages (application_id, created_at);
alter table public.messages enable row level security;

-- طرف المحادثة: المتقدم أو الشركة صاحبة الوظيفة، وبعد الموافقة على المقابلة فقط
create or replace function public.can_chat(app bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from applications a join jobs j on j.id = a.job_id
                 where a.id = app and a.status in ('interview','hired')
                   and (a.applicant_id = auth.uid() or j.company_id = auth.uid()));
$$;
grant execute on function public.can_chat(bigint) to authenticated;

create policy "chat read" on public.messages for select using (public.can_chat(application_id));
create policy "chat send" on public.messages for insert with check (sender_id = auth.uid() and public.can_chat(application_id));
create policy "chat mark read" on public.messages for update using (public.can_chat(application_id) and sender_id <> auth.uid());
grant select, insert on public.messages to authenticated;
grant update (read) on public.messages to authenticated;
grant usage, select on sequence public.messages_id_seq to authenticated;

-- إشعار للطرف الثاني عند كل رسالة
create or replace function public.notify_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare a record;
begin
  select ap.applicant_id, j.company_id, j.title, c.name into a
  from applications ap join jobs j on j.id = ap.job_id join companies c on c.id = j.company_id where ap.id = new.application_id;
  insert into notifications (user_id, title, body, link) values (
    case when new.sender_id = a.applicant_id then a.company_id else a.applicant_id end,
    '💬 رسالة جديدة',
    case when new.sender_id = a.applicant_id then a.title else a.name || ' — ' || a.title end || E'\n' || left(new.body, 120),
    '/chat/' || new.application_id);
  return new;
end $$;
drop trigger if exists on_message on public.messages;
create trigger on_message after insert on public.messages for each row execute function public.notify_message();

-- إرسال إشعار هاتف لأي طرف في المحادثة
create or replace function public.chat_push_targets(app bigint)
returns table (endpoint text, p256dh text, auth text)
language sql stable security definer set search_path = public as $$
  select s.endpoint, s.p256dh, s.auth from push_subscriptions s
  join applications ap on ap.id = app join jobs j on j.id = ap.job_id
  where public.can_chat(app)
    and s.user_id = case when ap.applicant_id = auth.uid() then j.company_id else ap.applicant_id end;
$$;
grant execute on function public.chat_push_targets(bigint) to authenticated;

-- التخصص الدقيق (اختياري) للمتقدم
alter table public.profiles add column if not exists sub_specialty text;
grant update (full_name, phone, country, degree, experience_years, specialty, sub_specialty) on public.profiles to authenticated;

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

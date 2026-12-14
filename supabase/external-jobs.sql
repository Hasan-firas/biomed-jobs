-- وظائف من القنوات: إعلانات منشورة بقنوات التليگرام العامة، تنعرض كما هي ويا طريقة التقديم الأصلية
create table if not exists public.external_jobs (
  id bigserial primary key,
  source text not null,              -- اسم القناة
  source_url text not null unique,   -- رابط المنشور (يمنع التكرار)
  title text not null,
  body text not null,
  emails text[] not null default '{}',
  phones text[] not null default '{}',
  posted_at timestamptz not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists external_jobs_posted on public.external_jobs (posted_at desc);

alter table public.external_jobs enable row level security;
drop policy if exists "external read" on public.external_jobs;
create policy "external read" on public.external_jobs for select using (not hidden or public.is_admin());
drop policy if exists "external admin" on public.external_jobs;
create policy "external admin" on public.external_jobs for all using (public.is_admin()) with check (public.is_admin());

grant select on public.external_jobs to anon, authenticated;
grant insert, update, delete on public.external_jobs to authenticated;
grant usage, select on sequence public.external_jobs_id_seq to authenticated;

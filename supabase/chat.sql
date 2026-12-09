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

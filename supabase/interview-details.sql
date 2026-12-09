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

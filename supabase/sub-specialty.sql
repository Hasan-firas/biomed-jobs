-- التخصص الدقيق (اختياري) للمتقدم
alter table public.profiles add column if not exists sub_specialty text;
grant update (full_name, phone, country, degree, experience_years, specialty, sub_specialty) on public.profiles to authenticated;

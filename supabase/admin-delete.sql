-- حذف حساب كامل من لوحة الإدارة (يحذف كل بياناته تلقائياً)
create or replace function public.admin_delete_user(uid uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  if uid = auth.uid() then raise exception 'cannot delete yourself'; end if;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;

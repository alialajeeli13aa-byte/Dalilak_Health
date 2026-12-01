-- إنهاء كل جلسات مستخدم (عند كلمة المرور المؤقتة من مدير المنصة). لخادم التطبيق فقط (service_role).
create or replace function public.revoke_user_sessions(uid uuid) returns void
language sql security definer set search_path = auth, public as $$
  delete from auth.sessions where user_id = uid;
$$;
revoke all on function public.revoke_user_sessions(uuid) from public, anon, authenticated;
grant execute on function public.revoke_user_sessions(uuid) to service_role;

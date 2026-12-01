-- دليلك الصحي: حاويات التخزين
-- facility-media: عامة (صور المعرض، الشعار، الغلاف، صور الأطباء)
-- licenses / receipts: خاصة — يقرؤها أعضاء المنشأة ومدير المنصة فقط. المسار يبدأ بمعرّف المنشأة: {facility_id}/{file}

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('facility-media', 'facility-media', true, 1048576, array['image/webp', 'image/jpeg', 'image/png']),
  ('licenses', 'licenses', false, 2097152, array['image/webp', 'image/jpeg', 'image/png', 'application/pdf']),
  ('receipts', 'receipts', false, 2097152, array['image/webp', 'image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

create or replace function public.storage_facility_id(object_name text) returns uuid
language plpgsql immutable as $$
begin
  return split_part(object_name, '/', 1)::uuid;
exception when others then
  return null;
end $$;

create policy media_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'facility-media');
create policy media_write on storage.objects for all to authenticated
  using (bucket_id = 'facility-media' and (public.is_facility_member(public.storage_facility_id(name)) or public.is_super_admin()))
  with check (bucket_id = 'facility-media' and (public.is_facility_member(public.storage_facility_id(name)) or public.is_super_admin()));

create policy private_docs_read on storage.objects for select to authenticated
  using (bucket_id in ('licenses', 'receipts') and (public.is_facility_member(public.storage_facility_id(name)) or public.is_super_admin()));
create policy private_docs_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('licenses', 'receipts') and public.is_facility_member(public.storage_facility_id(name)));
create policy private_docs_admin on storage.objects for delete to authenticated
  using (bucket_id in ('licenses', 'receipts') and public.is_super_admin());

-- دليلك الصحي: سياسات RLS (§6). كل جدول عليه RLS بدون استثناء.
-- خادم التطبيق يستخدم service_role ويطبّق نفس الشروط في src/lib/data/mutations.ts؛
-- هذه السياسات تحمي أي وصول مباشر بمفتاح anon أو بجلسة مستخدم.

do $$
declare t text;
begin
  foreach t in array array[
    'cities', 'services', 'specialties', 'plans', 'facilities', 'working_hours', 'facility_services', 'facility_photos',
    'doctors', 'doctor_affiliations', 'doctor_schedules', 'doctor_visits', 'pharmacy_duties', 'facility_reports',
    'profiles', 'facility_members', 'subscriptions', 'subscription_requests', 'payment_settings', 'facility_licenses',
    'facility_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ===== القوائم الثابتة: قراءة للجميع، والتعديل لمدير المنصة =====
do $$
declare t text;
begin
  foreach t in array array['cities', 'services', 'specialties', 'plans'] loop
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_read', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin())', t || '_admin', t);
  end loop;
end $$;

-- ===== المنشآت =====
-- الزائر يقرأ المفعّلة فقط؛ الأعضاء يقرؤون منشأتهم بأي حالة
create policy facilities_read on public.facilities for select to anon, authenticated
  using (status = 'active' or public.is_facility_member(id) or public.is_super_admin());
-- التسجيل: أي مستخدم مسجّل يُنشئ منشأة (تدخل pending عبر الـ trigger)
create policy facilities_insert on public.facilities for insert to authenticated with check (true);
-- العضو يعدّل منشأته (الحالة والترخيص والتمييز محميّة بالـ trigger)
create policy facilities_update on public.facilities for update to authenticated
  using (public.is_facility_member(id) or public.is_super_admin())
  with check (public.is_facility_member(id) or public.is_super_admin());
create policy facilities_delete on public.facilities for delete to authenticated using (public.is_super_admin());

-- ===== ما يتبع المنشأة: قراءة عامة للمفعّلة، والتعديل للأعضاء والمدير =====
do $$
declare t text;
begin
  foreach t in array array['working_hours', 'facility_services', 'pharmacy_duties', 'doctor_schedules'] loop
    execute format(
      'create policy %I on public.%I for select to anon, authenticated using (public.facility_is_public(facility_id) or public.is_facility_member(facility_id) or public.is_super_admin())',
      t || '_read', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_facility_member(facility_id) or public.is_super_admin()) with check (public.is_facility_member(facility_id) or public.is_super_admin())',
      t || '_write', t);
  end loop;
end $$;

-- الصور: تظهر للعامة فقط إذا الباقة فيها المعرض (الحد الأقصى في trigger guard_plan_limits)
create policy facility_photos_read on public.facility_photos for select to anon, authenticated
  using (
    (public.facility_is_public(facility_id) and coalesce((public.plan_feature(facility_id, 'gallery'))::text::boolean, false))
    or public.is_facility_member(facility_id) or public.is_super_admin()
  );
create policy facility_photos_write on public.facility_photos for all to authenticated
  using (public.is_facility_member(facility_id) or public.is_super_admin())
  with check (public.is_facility_member(facility_id) or public.is_super_admin());

-- ===== الأطباء =====
-- الملف الأساسي عام (الاسم والتخصص)؛ ظهوره في منشأة يتبع ارتباطاته وباقتها
create policy doctors_read on public.doctors for select to anon, authenticated using (true);
-- البيانات الأساسية تعدّلها المنشأة المالكة فقط
create policy doctors_insert on public.doctors for insert to authenticated
  with check (public.is_facility_member(owner_facility_id) or public.is_super_admin());
create policy doctors_update on public.doctors for update to authenticated
  using (public.is_facility_member(owner_facility_id) or public.is_super_admin())
  with check (
    public.is_facility_member(owner_facility_id) or public.is_super_admin()
    -- نقل الملكية لمنشأة أخرى مرتبطة بالطبيب عند فكّ ارتباط المالكة
    or exists (select 1 from public.doctor_affiliations a where a.doctor_id = doctors.id and a.facility_id = doctors.owner_facility_id)
  );
create policy doctors_delete on public.doctors for delete to authenticated
  using (public.is_facility_member(owner_facility_id) or public.is_super_admin());

-- الارتباطات: تظهر للعامة إذا المنشأة مفعّلة وباقتها فيها الأطباء
create policy doctor_affiliations_read on public.doctor_affiliations for select to anon, authenticated
  using (
    (public.facility_is_public(facility_id) and coalesce((public.plan_feature(facility_id, 'doctors'))::text::boolean, false))
    or public.is_facility_member(facility_id) or public.is_super_admin()
  );
create policy doctor_affiliations_write on public.doctor_affiliations for all to authenticated
  using (public.is_facility_member(facility_id) or public.is_super_admin())
  with check (public.is_facility_member(facility_id) or public.is_super_admin());

-- الزيارات: تظهر للعامة لين ends_on، ونفس شرط باقة الأطباء
create policy doctor_visits_read on public.doctor_visits for select to anon, authenticated
  using (
    (ends_on >= (now() at time zone 'Africa/Tripoli')::date and public.facility_is_public(facility_id)
      and coalesce((public.plan_feature(facility_id, 'doctors'))::text::boolean, false))
    or public.is_facility_member(facility_id) or public.is_super_admin()
  );
create policy doctor_visits_write on public.doctor_visits for all to authenticated
  using (public.is_facility_member(facility_id) or public.is_super_admin())
  with check (public.is_facility_member(facility_id) or public.is_super_admin());

-- ===== البلاغات: إدراج للجميع (بدون بيانات عن الزائر)، والمتابعة لأصحاب المنشأة والمدير =====
create policy facility_reports_insert on public.facility_reports for insert to anon, authenticated
  with check (status = 'open' and resolved_at is null and public.facility_is_public(facility_id));
create policy facility_reports_read on public.facility_reports for select to authenticated
  using (public.is_facility_member(facility_id) or public.is_super_admin());
create policy facility_reports_update on public.facility_reports for update to authenticated
  using (public.is_facility_member(facility_id) or public.is_super_admin())
  with check (public.is_facility_member(facility_id) or public.is_super_admin());

-- ===== الملفات الشخصية والعضوية =====
create policy profiles_read on public.profiles for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

create policy facility_members_read on public.facility_members for select to authenticated
  using (user_id = auth.uid() or public.is_facility_member(facility_id) or public.is_super_admin());
create policy facility_members_admin on public.facility_members for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ===== الاشتراكات: القراءة لأصحاب المنشأة، والتعديل لمدير المنصة فقط =====
create policy subscriptions_read on public.subscriptions for select to authenticated
  using (public.is_facility_member(facility_id) or public.is_super_admin());
create policy subscriptions_admin on public.subscriptions for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- طلبات الاشتراك: الإدراج لأعضاء المنشأة (طلب واحد قيد المراجعة — فهرس فريد)، وسحب طلبهم قبل المراجعة
create policy subscription_requests_read on public.subscription_requests for select to authenticated
  using (public.is_facility_member(facility_id) or public.is_super_admin());
create policy subscription_requests_insert on public.subscription_requests for insert to authenticated
  with check (public.is_facility_member(facility_id) and status = 'pending' and reviewed_at is null);
create policy subscription_requests_withdraw on public.subscription_requests for delete to authenticated
  using ((public.is_facility_member(facility_id) and status = 'pending') or public.is_super_admin());
create policy subscription_requests_review on public.subscription_requests for update to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- بيانات الدفع: قراءة لأي مستخدم مسجّل، وتعديل لمدير المنصة
create policy payment_settings_read on public.payment_settings for select to authenticated using (true);
create policy payment_settings_admin on public.payment_settings for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ===== التراخيص: لا قراءة عامة أبداً =====
create policy facility_licenses_read on public.facility_licenses for select to authenticated
  using (public.is_facility_member(facility_id) or public.is_super_admin());
create policy facility_licenses_insert on public.facility_licenses for insert to authenticated
  with check (public.is_facility_member(facility_id) and status = 'pending' and reviewed_at is null);
create policy facility_licenses_review on public.facility_licenses for update to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ===== الإحصائيات: إدراج للجميع، وقراءة لأصحاب الباقة التي فيها analytics =====
create policy facility_events_insert on public.facility_events for insert to anon, authenticated
  with check (public.facility_is_public(facility_id) and created_at >= now() - interval '1 minute');
create policy facility_events_read on public.facility_events for select to authenticated
  using (
    (public.is_facility_member(facility_id) and coalesce((public.plan_feature(facility_id, 'analytics'))::text::boolean, false))
    or public.is_super_admin()
  );

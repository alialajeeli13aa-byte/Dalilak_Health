-- دليلك الصحي: الدوال (RPC) والقيود التي تحرس البيانات
-- كل الأوقات حسب توقيت طرابلس (Africa/Tripoli). day_of_week: 0 = السبت … 6 = الجمعة

-- ===== مساعدات الصلاحيات =====
create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_super_admin from public.profiles where user_id = auth.uid()), false);
$$;

create or replace function public.is_facility_member(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.facility_members where facility_id = fid and user_id = auth.uid());
$$;

create or replace function public.facility_is_public(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.facilities where id = fid and status = 'active');
$$;

-- ===== توحيد الكتابة العربية (مقابل normalizeArabic في src/lib/arabic.ts) =====
create or replace function public.normalize_arabic(t text) returns text
language sql immutable parallel safe as $$
  select trim(regexp_replace(lower(
    translate(
      regexp_replace(coalesce(t, ''), '[ً-ٰٟـ]', '', 'g'),  -- التشكيل والتطويل
      'أإآٱةى٠١٢٣٤٥٦٧٨٩',
      'ااااهي0123456789'
    )), '\s+', ' ', 'g'));
$$;

-- ===== current_plan: الباقة الفعّالة، أو المجانية إذا انتهى الاشتراك =====
create or replace function public.current_plan(fid uuid, at timestamptz default now())
returns public.plans
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select p from public.subscriptions s join public.plans p on p.id = s.plan_id
      where s.facility_id = fid and s.status = 'active' and s.starts_at <= at and at < s.ends_at
      order by s.ends_at desc limit 1),
    (select p from public.plans p where p.key = 'free')
  );
$$;

create or replace function public.plan_feature(fid uuid, feature text) returns jsonb
language sql stable security definer set search_path = public as $$
  select (public.current_plan(fid)).features -> feature;
$$;

-- ===== is_open_now: ساعات العمل (مع الفترات التي تعدّي منتصف الليل) + المناوبات + 24 ساعة =====
create or replace function public.is_open_now(fid uuid, at timestamptz default now()) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  local_ts timestamp := at at time zone 'Africa/Tripoli';
  today smallint := ((extract(dow from local_ts)::int + 1) % 7)::smallint;  -- الأحد=0 في Postgres ← السبت=0 عندنا
  yesterday smallint := ((extract(dow from local_ts)::int + 6) % 7)::smallint;
  t time := local_ts::time;
begin
  if exists (select 1 from public.facilities where id = fid and is_24_7) then
    return true;
  end if;
  -- الصيدلية المناوبة مفتوحة حتى برّا ساعاتها
  if exists (select 1 from public.pharmacy_duties where facility_id = fid and starts_at <= at and at < ends_at) then
    return true;
  end if;
  return exists (
    select 1 from public.working_hours h
    where h.facility_id = fid and not h.is_closed and (
      -- فترة اليوم العادية
      (h.day_of_week = today and h.opens_at < h.closes_at and t >= h.opens_at and t < h.closes_at)
      -- فترة تبدأ اليوم وتعدّي منتصف الليل (أو 24 ساعة: 00:00–00:00)
      or (h.day_of_week = today and h.closes_at <= h.opens_at and t >= h.opens_at)
      -- بقية فترة الأمس اللي عدّت منتصف الليل
      or (h.day_of_week = yesterday and h.closes_at <= h.opens_at and t < h.closes_at)
    )
  );
end $$;

-- ===== nearby_facilities: الأقرب بالمسافة الحقيقية (PostGIS) =====
-- المميزة (باقتها فيها featured) تتقدّم فقط داخل نفس نطاق المسافة (كل 2 كم)
create or replace function public.nearby_facilities(
  lat double precision,
  lng double precision,
  radius_km double precision default 25,
  types public.facility_type[] default null,
  open_now boolean default false,
  max_results integer default 100
)
returns table (id uuid, distance_m integer, featured boolean)
language sql stable security definer set search_path = public, extensions as $$
  with origin as (
    select st_setsrid(st_makepoint(lng, lat), 4326)::geography as g
  ),
  candidates as (
    select f.id,
           round(st_distance(f.location, o.g))::integer as distance_m,
           (f.is_featured and coalesce((public.current_plan(f.id)).features ->> 'featured', 'false')::boolean) as featured
    from public.facilities f, origin o
    where f.status = 'active'
      and (types is null or cardinality(types) = 0 or f.type = any (types))
      and st_dwithin(f.location, o.g, least(radius_km, 1500) * 1000)
  )
  select c.id, c.distance_m, c.featured
  from candidates c
  where not open_now or public.is_open_now(c.id)
  order by floor(c.distance_m / 2000.0), c.featured desc, c.distance_m
  limit greatest(1, least(max_results, 500));
$$;

-- ===== قيود لا تتجاوزها الواجهة ولا الطلبات المباشرة =====

-- حقول يعدّلها مدير المنصة فقط: الحالة، الترخيص، التمييز. والتفعيل يحتاج ترخيصاً مقبولاً وسارياً.
create or replace function public.guard_facility_admin_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- مفتاح service_role (خادم التطبيق) يطبّق نفس الشروط في src/lib/data/mutations.ts،
  -- و pg_trigger_depth() > 1 = تحديث is_verified من مزامنة الترخيص (ليس من المستخدم)
  if auth.role() = 'service_role' or public.is_super_admin() or pg_trigger_depth() > 1 then
    null;
  elsif tg_op = 'INSERT' then
    new.status := 'pending';
    new.is_verified := false;
    new.is_featured := false;
  elsif new.status is distinct from old.status
     or new.is_verified is distinct from old.is_verified
     or new.is_featured is distinct from old.is_featured then
    raise exception 'admin_only' using errcode = '42501';
  end if;

  -- الإدراج من غير المدير يبدأ «بانتظار الموافقة» دائماً (أعلاه)، فالشرط على التحويل إلى «مفعّلة»
  if tg_op = 'UPDATE' and new.status = 'active' and old.status is distinct from 'active' and not exists (
    select 1 from public.facility_licenses l
    where l.facility_id = new.id and l.status = 'approved' and l.expires_on >= (now() at time zone 'Africa/Tripoli')::date
  ) then
    raise exception 'licenseRequired' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger facilities_guard before insert or update on public.facilities
  for each row execute function public.guard_facility_admin_fields();

-- is_verified يتبع الترخيص: يُحسب من التراخيص المقبولة والسارية
create or replace function public.sync_facility_verified() returns trigger
language plpgsql security definer set search_path = public as $$
declare fid uuid := coalesce(new.facility_id, old.facility_id);
begin
  update public.facilities f set is_verified = exists (
    select 1 from public.facility_licenses l
    where l.facility_id = fid and l.status = 'approved' and l.expires_on >= (now() at time zone 'Africa/Tripoli')::date
  ) where f.id = fid;
  return null;
end $$;
create trigger facility_licenses_sync_verified after insert or update or delete on public.facility_licenses
  for each row execute function public.sync_facility_verified();

-- لا يمنح أحد نفسه صلاحية مدير المنصة
create or replace function public.guard_profile_admin_flag() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.role() <> 'service_role' and not public.is_super_admin()
     and (tg_op = 'INSERT' and new.is_super_admin or tg_op = 'UPDATE' and new.is_super_admin is distinct from old.is_super_admin) then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.guard_profile_admin_flag();

-- حدود الباقة: الأطباء (عدد الارتباطات) والصور
create or replace function public.guard_plan_limits() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  features jsonb := (public.current_plan(new.facility_id)).features;
  used integer;
begin
  if auth.role() = 'service_role' or public.is_super_admin() then
    return new;
  end if;
  if tg_table_name = 'doctor_affiliations' then
    if not coalesce((features ->> 'doctors')::boolean, false) then
      raise exception 'planNoDoctors' using errcode = '42501';
    end if;
    select count(*) into used from public.doctor_affiliations where facility_id = new.facility_id;
    if used >= coalesce((features ->> 'max_doctors')::int, 0) then
      raise exception 'maxDoctorsReached' using errcode = '42501';
    end if;
  elsif tg_table_name = 'doctor_visits' then
    if not coalesce((features ->> 'doctors')::boolean, false) then
      raise exception 'planNoDoctors' using errcode = '42501';
    end if;
  elsif tg_table_name = 'facility_photos' then
    if not coalesce((features ->> 'gallery')::boolean, false) then
      raise exception 'planNoGallery' using errcode = '42501';
    end if;
    select count(*) into used from public.facility_photos where facility_id = new.facility_id;
    if used >= coalesce((features ->> 'max_photos')::int, 0) then
      raise exception 'maxPhotosReached' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger doctor_affiliations_limits before insert on public.doctor_affiliations
  for each row execute function public.guard_plan_limits();
create trigger doctor_visits_limits before insert on public.doctor_visits
  for each row execute function public.guard_plan_limits();
create trigger facility_photos_limits before insert on public.facility_photos
  for each row execute function public.guard_plan_limits();

-- ===== صلاحيات تنفيذ الدوال =====
grant execute on function public.nearby_facilities(double precision, double precision, double precision, public.facility_type[], boolean, integer) to anon, authenticated;
grant execute on function public.is_open_now(uuid, timestamptz) to anon, authenticated;
grant execute on function public.current_plan(uuid, timestamptz) to anon, authenticated;
grant execute on function public.normalize_arabic(text) to anon, authenticated;

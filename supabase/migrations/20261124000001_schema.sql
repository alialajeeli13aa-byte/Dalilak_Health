-- دليلك الصحي: الجداول الأساسية (§6 في CLAUDE.md)
-- الموقع يُخزَّن كـ lat/lng ويُشتق منه عمود PostGIS (location) تلقائياً، فالتطبيق يكتب أرقاماً عادية
-- والبحث الجغرافي (الأقرب) يتم في قاعدة البيانات عبر الفهرس المكاني.

create extension if not exists postgis with schema extensions;

-- ===== الأنواع =====
create type public.facility_type as enum ('hospital', 'clinic', 'lab', 'ambulance', 'specialized_center', 'pharmacy');
create type public.facility_status as enum ('pending', 'active', 'suspended');
create type public.plan_key as enum ('free', 'basic', 'premium');
create type public.subscription_status as enum ('active', 'expired', 'cancelled');
create type public.payment_method as enum ('manual', 'plutu');
create type public.member_role as enum ('owner', 'editor');
create type public.event_kind as enum ('view', 'call', 'directions');
create type public.report_kind as enum ('phone_unreachable', 'closed_permanently', 'wrong_hours', 'wrong_location', 'wrong_info');
create type public.report_status as enum ('open', 'resolved');
create type public.review_status as enum ('pending', 'approved', 'rejected');

-- updated_at يتحدّث تلقائياً مع أي تعديل، إلا إذا حدّده التطبيق صراحةً.
-- المنشآت والأطباء خارج هذا: updated_at عندهم = «آخر تحديث للبيانات» ويحدّده التطبيق
-- (تعديل البيانات أو «بياناتي صحيحة»)، فلا يتغيّر مثلاً عند تبديل «مميزة» من الإدارة.
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  if new.updated_at is not distinct from old.updated_at then
    new.updated_at := now();
  end if;
  return new;
end $$;

-- ===== القوائم الثابتة =====
create table public.cities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text not null default '',
  slug text not null unique,
  lat double precision not null,
  lng double precision not null,
  center extensions.geography(Point, 4326)
    generated always as (extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text not null default '',
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.specialties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text not null default '',
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  key public.plan_key not null unique,
  name text not null,
  name_en text not null default '',
  price_lyd numeric(10, 2) not null default 0 check (price_lyd >= 0),
  -- {"doctors": bool, "max_doctors": int, "gallery": bool, "max_photos": int, "featured": bool, "analytics": bool}
  features jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ===== المنشآت =====
create table public.facilities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  name_en text,
  name_normalized text not null,
  type public.facility_type not null,
  city_id uuid not null references public.cities (id),
  address text not null default '',
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  location extensions.geography(Point, 4326)
    generated always as (extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography) stored,
  phones text[] not null default '{}',
  whatsapp text,
  email text,
  description text,
  cover_image text,
  logo text,
  is_24_7 boolean not null default false,
  status public.facility_status not null default 'pending',
  -- ترخيص مقبول وساري (يُحدَّث من مراجعة الترخيص، لا يُمنح يدوياً)
  is_verified boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index facilities_location_idx on public.facilities using gist (location);
create index facilities_city_type_idx on public.facilities (city_id, type) where status = 'active';
create index facilities_name_normalized_idx on public.facilities (name_normalized);

-- يدعم أكثر من فترة في اليوم. day_of_week: 0 = السبت … 6 = الجمعة
create table public.working_hours (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  is_closed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index working_hours_facility_idx on public.working_hours (facility_id);

create table public.facility_services (
  facility_id uuid not null references public.facilities (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (facility_id, service_id)
);

create table public.facility_photos (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities (id) on delete cascade,
  url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index facility_photos_facility_idx on public.facility_photos (facility_id, sort_order);

-- ===== الأطباء (شخص مستقل يخدم في أكثر من منشأة، §12) =====
create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  full_name text not null,
  full_name_en text,
  full_name_normalized text not null,
  specialty_id uuid not null references public.specialties (id),
  title text,
  photo text,
  bio text,
  -- المنشأة التي أنشأت الملف وتعدّل بياناته الأساسية (تنتقل الملكية عند فكّ الارتباط)
  owner_facility_id uuid not null references public.facilities (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index doctors_name_normalized_idx on public.doctors (full_name_normalized);

create table public.doctor_affiliations (
  doctor_id uuid not null references public.doctors (id) on delete cascade,
  facility_id uuid not null references public.facilities (id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (doctor_id, facility_id)
);
create index doctor_affiliations_facility_idx on public.doctor_affiliations (facility_id);

create table public.doctor_schedules (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors (id) on delete cascade,
  facility_id uuid not null references public.facilities (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  starts_at time not null,
  ends_at time not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index doctor_schedules_doctor_idx on public.doctor_schedules (doctor_id, facility_id);

create table public.doctor_visits (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors (id) on delete cascade,
  facility_id uuid not null references public.facilities (id) on delete cascade,
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  visiting_from text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index doctor_visits_ends_idx on public.doctor_visits (ends_on);

-- ===== الصيدليات المناوبة =====
create table public.pharmacy_duties (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index pharmacy_duties_facility_idx on public.pharmacy_duties (facility_id, ends_at);

-- ===== بلاغات الزوار (بدون أي بيانات شخصية) =====
create table public.facility_reports (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities (id) on delete cascade,
  kind public.report_kind not null,
  note text check (char_length(note) <= 500),
  status public.report_status not null default 'open',
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index facility_reports_facility_idx on public.facility_reports (facility_id, status);

-- ===== المستخدمون والعضوية =====
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  is_super_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.facility_members (
  facility_id uuid not null references public.facilities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'owner',
  created_at timestamptz not null default now(),
  primary key (facility_id, user_id)
);
create index facility_members_user_idx on public.facility_members (user_id);

-- ===== الباقات والاشتراكات =====
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities (id) on delete cascade,
  plan_id uuid not null references public.plans (id),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  status public.subscription_status not null default 'active',
  payment_method public.payment_method not null default 'manual',
  payment_ref text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_facility_idx on public.subscriptions (facility_id, status, ends_at);

create table public.subscription_requests (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities (id) on delete cascade,
  plan_id uuid not null references public.plans (id),
  months integer not null check (months between 1 and 24),
  amount_lyd numeric(10, 2) not null check (amount_lyd >= 0),
  -- مسار الإيصال في حاوية التخزين الخاصة receipts (لا يظهر للزوار)
  receipt_path text not null,
  payment_ref text,
  note text,
  status public.review_status not null default 'pending',
  rejection_reason text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- طلب واحد قيد المراجعة لكل منشأة في نفس الوقت
create unique index subscription_requests_one_pending on public.subscription_requests (facility_id) where status = 'pending';

-- صف واحد يحرره مدير المنصة، ويظهر للمنشآت في خطوة الدفع
create table public.payment_settings (
  id smallint primary key default 1 check (id = 1),
  bank_name text not null default '',
  account_holder text not null default '',
  account_number text not null default '',
  iban text,
  instructions text,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- ===== التراخيص (إجبارية، §12) =====
create table public.facility_licenses (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities (id) on delete cascade,
  number text not null,
  authority text not null,
  expires_on date not null,
  -- مسار الملف في حاوية التخزين الخاصة licenses
  file_path text not null,
  status public.review_status not null default 'pending',
  rejection_reason text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index facility_licenses_facility_idx on public.facility_licenses (facility_id, status, expires_on);

-- ===== الإحصائيات (بدون أي بيانات عن الزائر) =====
create table public.facility_events (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities (id) on delete cascade,
  kind public.event_kind not null,
  created_at timestamptz not null default now()
);
create index facility_events_facility_idx on public.facility_events (facility_id, created_at);

-- ===== updated_at =====
do $$
declare t text;
begin
  foreach t in array array[
    'cities', 'services', 'specialties', 'plans', 'working_hours', 'facility_photos',
    'doctor_schedules', 'doctor_visits', 'pharmacy_duties', 'facility_reports', 'profiles', 'subscriptions',
    'subscription_requests', 'facility_licenses'
  ] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.touch_updated_at()', t || '_touch', t);
  end loop;
end $$;

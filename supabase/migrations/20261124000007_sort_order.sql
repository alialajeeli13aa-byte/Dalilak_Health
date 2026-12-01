-- ترتيب العرض للقوائم الثابتة (المدن: طرابلس أولاً وهي المدينة الافتراضية للخريطة، ثم بنغازي...)
alter table public.cities add column sort_order integer not null default 0;
alter table public.services add column sort_order integer not null default 0;
alter table public.specialties add column sort_order integer not null default 0;
create index cities_sort_idx on public.cities (sort_order);

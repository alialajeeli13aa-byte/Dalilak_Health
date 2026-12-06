-- دمج البلاغات: بلاغ مفتوح واحد لكل (منشأة، نوع) بعدّاد للزوار وآخر 5 ملاحظات مختلفة.
-- يحل محل «البلاغ المكرر خلال 10 دقائق» وسقف الخمسين بلاغاً. الحد لكل زائر في الخادم (الذاكرة فقط).

alter table public.facility_reports
  add column report_count integer not null default 1 check (report_count >= 1),
  add column last_reported_at timestamptz,
  add column notes text[] not null default '{}' check (cardinality(notes) <= 5);

-- البلاغات الموجودة: ملاحظتها تصير أول عنصر، وآخر بلاغ = تاريخ إنشائها
update public.facility_reports
set notes = case when note is null or note = '' then '{}' else array[note] end,
    last_reported_at = created_at;

-- دمج البلاغات المفتوحة المكررة: يبقى الأقدم، ويأخذ العدد وآخر تاريخ وآخر 5 ملاحظات مختلفة
with grouped as (
  select facility_id, kind,
         (array_agg(id order by created_at, id))[1] as keep_id,
         count(*)::int as total,
         max(created_at) as last_at
  from public.facility_reports
  where status = 'open'
  group by facility_id, kind
  having count(*) > 1
),
recent_notes as (
  select g.keep_id,
         coalesce((
           select array_agg(n.note order by n.last_at desc)
           from (
             select r.note, max(r.created_at) as last_at
             from public.facility_reports r
             where r.facility_id = g.facility_id and r.kind = g.kind and r.status = 'open'
               and r.note is not null and r.note <> ''
             group by r.note
             order by last_at desc
             limit 5
           ) n
         ), '{}') as notes
  from grouped g
)
update public.facility_reports f
set report_count = g.total,
    last_reported_at = g.last_at,
    notes = rn.notes
from grouped g
join recent_notes rn on rn.keep_id = g.keep_id
where f.id = g.keep_id;

delete from public.facility_reports f
using (
  select id, row_number() over (partition by facility_id, kind order by created_at, id) as rn
  from public.facility_reports
  where status = 'open'
) d
where f.id = d.id and d.rn > 1;

alter table public.facility_reports
  alter column last_reported_at set not null,
  alter column last_reported_at set default now(),
  drop column note;

-- القاعدة نفسها تمنع بلاغين مفتوحين من النوع نفسه لمنشأة واحدة
create unique index facility_reports_open_kind_idx
  on public.facility_reports (facility_id, kind) where status = 'open';

-- الإدراج المباشر (بمفتاح anon) يبدأ دائماً من بلاغ واحد؛ الدمج يتم في الخادم
drop policy facility_reports_insert on public.facility_reports;
create policy facility_reports_insert on public.facility_reports for insert to anon, authenticated
  with check (
    status = 'open' and resolved_at is null and report_count = 1 and cardinality(notes) <= 1
    and public.facility_is_public(facility_id)
  );

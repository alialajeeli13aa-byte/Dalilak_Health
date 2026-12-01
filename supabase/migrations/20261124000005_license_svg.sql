-- صور التراخيص في البيانات الأولية بصيغة SVG (تُعرض كصورة فقط عبر <img>، فلا تُنفَّذ)
update storage.buckets
set allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png', 'image/svg+xml', 'application/pdf']
where id = 'licenses';

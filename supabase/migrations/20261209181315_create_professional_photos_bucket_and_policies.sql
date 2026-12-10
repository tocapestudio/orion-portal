-- Bucket privado para la fotografia de perfil de cada profesional,
-- INDEPENDIENTE del bucket "athlete-photos" (fotos de deportistas) -
-- ver src/lib/validation/professionalPhoto.ts. Limite 5 MB, solo
-- JPEG/PNG/WebP. Cada profesional solo puede leer/escribir dentro de su
-- propia carpeta (primer segmento de storage.objects.name = su propio
-- auth.uid()), sin relacion con ningun deportista ni con
-- core.is_professional_of_athlete().

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'professional-photos',
  'professional-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "professional_photos_select_own"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'professional-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "professional_photos_insert_own"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'professional-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "professional_photos_update_own"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'professional-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'professional-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "professional_photos_delete_own"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'professional-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('avatars','avatars',true,5242880,array['image/webp'])
on conflict (id) do nothing;
-- Lecture publique des photos de profil, écriture limitée au fichier du propriétaire.
create policy lumo_photo_owner on storage.objects for all to authenticated
using(bucket_id='avatars' and name=(select auth.uid())::text||'/photo.webp')
with check(bucket_id='avatars' and name=(select auth.uid())::text||'/photo.webp');
-- Des politiques permissives préexistantes ne doivent pas élargir les écritures.
create policy lumo_avatar_insert on storage.objects as restrictive for insert to public
with check(bucket_id<>'avatars' or name=(select auth.uid())::text||'/photo.webp');
create policy lumo_avatar_update on storage.objects as restrictive for update to public
using(bucket_id<>'avatars' or name=(select auth.uid())::text||'/photo.webp')
with check(bucket_id<>'avatars' or name=(select auth.uid())::text||'/photo.webp');
create policy lumo_avatar_delete on storage.objects as restrictive for delete to public
using(bucket_id<>'avatars' or name=(select auth.uid())::text||'/photo.webp');
commit;
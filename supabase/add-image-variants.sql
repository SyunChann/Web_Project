-- 원본과 분리된 공개 WebP 사본입니다. 일반 회원은 업로드·교체·삭제할 수 없습니다.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('image-variants','image-variants',true,5242880,array['image/webp'])
on conflict(id) do update set public=true,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "image variants public read" on storage.objects;
create policy "image variants public read" on storage.objects for select to anon,authenticated using (bucket_id='image-variants');
-- 나중에 다른 범위의 허용 정책이 생겨도 브라우저의 쓰기를 차단합니다.
drop policy if exists "image variants no member insert" on storage.objects;
create policy "image variants no member insert" on storage.objects as restrictive for insert to anon,authenticated with check(bucket_id<>'image-variants');
drop policy if exists "image variants no member update" on storage.objects;
create policy "image variants no member update" on storage.objects as restrictive for update to anon,authenticated using(bucket_id<>'image-variants') with check(bucket_id<>'image-variants');
drop policy if exists "image variants no member delete" on storage.objects;
create policy "image variants no member delete" on storage.objects as restrictive for delete to anon,authenticated using(bucket_id<>'image-variants');
commit;

-- 사본 버킷의 공개 조회와 서버 전용 쓰기 경계를 임시 메타데이터로 검증합니다.
begin;
do $test$ declare member_id uuid:=gen_random_uuid();
begin
 perform set_config('audit.image_member',member_id::text,true);
 perform set_config('audit.image_name','audit-'||gen_random_uuid()::text||'.webp',true);
 insert into auth.users(id,aud,role,email,raw_user_meta_data,email_confirmed_at)
 values(member_id,'authenticated','authenticated',member_id||'@example.invalid',
 jsonb_build_object('nickname','검증_'||left(member_id::text,8),'terms_version','2026-11-18','privacy_version','2026-11-18'),now());
 insert into storage.objects(bucket_id,name,metadata) values('image-variants',current_setting('audit.image_name'),'{"mimetype":"image/webp","size":1024}');
end $test$;
select set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $test$ declare n integer;
begin
 select count(*) into n from storage.objects where bucket_id='image-variants' and name=current_setting('audit.image_name');
 if n<>1 then raise exception '공개 사본 조회 실패'; end if;
 begin
  insert into storage.objects(bucket_id,name) values('image-variants','untrusted.webp');
  raise exception '비로그인 사본 쓰기 허용';
 exception when insufficient_privilege then null; end;
end $test$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',current_setting('audit.image_member'))::text,true);
set local role authenticated;
do $test$ declare n integer;
begin
 begin
  insert into storage.objects(bucket_id,name) values('image-variants','member.webp');
  raise exception '회원 사본 쓰기 허용';
 exception when insufficient_privilege then null; end;
 update storage.objects set name='changed.webp' where bucket_id='image-variants' and name=current_setting('audit.image_name');
 get diagnostics n=row_count;
 if n<>0 then raise exception '회원 사본 변경 허용'; end if;
 begin
  delete from storage.objects where bucket_id='image-variants' and name=current_setting('audit.image_name');
  get diagnostics n=row_count;
  if n<>0 then raise exception '회원 사본 삭제 허용'; end if;
 exception when insufficient_privilege then null; end;
end $test$;
reset role;
set local role service_role;
do $test$ declare n integer;
begin
 update storage.objects set metadata='{"mimetype":"image/webp","size":1025}' where bucket_id='image-variants' and name=current_setting('audit.image_name');
 get diagnostics n=row_count;
 if n<>1 then raise exception '서버 사본 쓰기 실패'; end if;
end $test$;
reset role;
rollback;
select 'PASS: 이미지 사본은 공개 조회·서버 전용 쓰기를 유지하며 원본과 분리됨' as result;

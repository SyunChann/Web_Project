-- 원본 글을 변경하지 않는 롤백 검증입니다.
begin;
create temporary table travel_test_ids(id text primary key);
do $test$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); template jsonb; prefix text:='audit-travel-'||gen_random_uuid(); suffix text; owner uuid;
begin
  perform set_config('audit.a',a::text,true); perform set_config('audit.b',b::text,true); perform set_config('audit.prefix',prefix,true);
  insert into auth.users(id,aud,role,email,raw_user_meta_data,email_confirmed_at)
    select u,'authenticated','authenticated',u||'@example.invalid',
      jsonb_build_object('nickname','검증_'||left(u::text,8),'terms_version','2026-11-18','privacy_version','2026-11-18'),now()
    from unnest(array[a,b]) u;
  select to_jsonb(t) into template from public.travel t limit 1;
  if template is null then raise exception '여행 검증 템플릿 없음'; end if;
  foreach suffix in array array['one','two','foreign','foreign2','delete1','delete2','day','scope','modern','null'] loop
    owner:=case when suffix in ('foreign','foreign2') then b when suffix='null' then null else a end;
    insert into public.travel select (jsonb_populate_record(null::public.travel,template||jsonb_build_object(
      'id',prefix||'-'||suffix,'author_id',owner,'trip_title',case when suffix in ('delete1','delete2') then prefix||'-delete' else prefix end,'scope',case when suffix='scope' then 'domestic' else 'overseas' end,
      'created_at',case when suffix='day' then '2026-12-02T00:00:00Z' else '2026-12-01T00:00:00Z' end,
      'itinerary',case when suffix='modern' then '[{"storeName":"장소","visitedAt":"2026-12-01"}]'::jsonb else '[]'::jsonb end
    ))).*;
  end loop;
end $test$;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('audit.b'),'role','authenticated')::text,true);
set local role authenticated;
do $test$ begin
  begin
    perform public.manage_travel_v1(current_setting('audit.prefix')||'-one',null,true);
    raise exception '타인 삭제 허용';
  exception when insufficient_privilege or no_data_found then null; end;
  begin
    perform public.manage_travel_v1(current_setting('audit.prefix')||'-one','{"title":"침범"}',false);
    raise exception '타인 수정 허용';
  exception when insufficient_privilege or no_data_found then null; end;
end $test$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('audit.a'),'role','authenticated')::text,true);
set local role authenticated;
do $test$ declare ids text[]; n integer;
begin
  begin
    perform public.manage_travel_v1(current_setting('audit.prefix')||'-one','{"author_id":null}',false);
    raise exception '작성자 변경 허용';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.manage_travel_v1(current_setting('audit.prefix')||'-one','{"title":"실패","visited_at":"잘못된 날짜","itinerary":[{"storeName":"장소","visitedAt":"2026-12-01"}]}',false);
    raise exception '잘못된 수정 허용';
  exception when invalid_datetime_format then null; end;
  select count(*) into n from public.travel where id in(current_setting('audit.prefix')||'-one',current_setting('audit.prefix')||'-two');
  if n<>2 then raise exception '실패 시 일부 삭제됨'; end if;
  ids:=public.manage_travel_v1(current_setting('audit.prefix')||'-one','{"title":"통합","itinerary":[{"storeName":"장소","visitedAt":"2026-12-01"}]}',false);
  if cardinality(ids)<>2 then raise exception '묶음 경계 오류'; end if;
  if exists(select 1 from public.travel where id=current_setting('audit.prefix')||'-two') then raise exception '묶음 잔여 행'; end if;
  ids:=public.manage_travel_v1(current_setting('audit.prefix')||'-one',null,true);
  if cardinality(ids)<>1 then raise exception '현대 기록 묶음 삭제 오류'; end if;
  ids:=public.manage_travel_v1(current_setting('audit.prefix')||'-delete1',null,true);
  if cardinality(ids)<>2 then raise exception '예전 여행 묶음 전체 삭제 실패'; end if;
  if exists(select 1 from public.travel where id=any(ids)) then raise exception '삭제 후 묶음 잔존'; end if;
  select count(*) into n from public.travel where id in(current_setting('audit.prefix')||'-day',current_setting('audit.prefix')||'-scope',current_setting('audit.prefix')||'-foreign');
  if n<>3 then raise exception '다른 여행 영향'; end if;
  ids:=public.manage_travel_v1(current_setting('audit.prefix')||'-modern',null,true);
  if cardinality(ids)<>1 then raise exception '단일 삭제 오류'; end if;
end $test$;
reset role;
-- 실제 관리자 ID는 출력하지 않습니다.
do $test$ declare u record; found_admin boolean:=false;
begin
  for u in select id,email from auth.users where email_confirmed_at is not null and deleted_at is null loop
    perform set_config('request.jwt.claims',jsonb_build_object('sub',u.id,'email',u.email,'role','authenticated')::text,true);
    if public.is_admin() then found_admin:=true; exit; end if;
  end loop;
  if not found_admin then raise exception '관리자 검증 계정 없음'; end if;
end $test$;
set local role authenticated;
do $test$ declare ids text[];
begin
  ids:=public.manage_travel_v1(current_setting('audit.prefix')||'-foreign','{"title":"관리자 수정","itinerary":[{"storeName":"장소","visitedAt":"2026-12-01"}]}',false);
  if cardinality(ids)<>2 then raise exception '관리자 수정 실패'; end if;
  ids:=public.manage_travel_v1(current_setting('audit.prefix')||'-null',null,true);
  if cardinality(ids)<>1 then raise exception '작성자 없는 글 관리자 삭제 실패'; end if;
end $test$;
reset role;
select set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $test$ begin
  begin
    perform public.manage_travel_v1(current_setting('audit.prefix')||'-day',null,true);
    raise exception '비로그인 삭제 허용';
  exception when insufficient_privilege or no_data_found then null; end;
end $test$;
reset role;
rollback;
select 'PASS: 여행 관리 RPC 권한·묶음 경계·통합·원자성·관리자·비로그인 검증' as result;

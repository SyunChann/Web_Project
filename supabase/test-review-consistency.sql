-- 임시 계정·게시글만 만들며 모든 검증 자료는 마지막에 롤백합니다.
begin;
do $$ declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
begin
  perform set_config('test.review_a',a::text,true);
  perform set_config('test.review_b',b::text,true);
  insert into auth.users(id,aud,role,email,raw_user_meta_data,email_confirmed_at)
  select id,'authenticated','authenticated',id||'@example.invalid',
    jsonb_build_object('nickname','검증_'||left(id::text,8),'terms_version','2026-11-18','privacy_version','2026-11-18'),now()
  from (values(a),(b)) v(id);
end $$;
select set_config('request.jwt.claim.sub',current_setting('test.review_a'),true),
  set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.review_a'),'role','authenticated')::text,true);
set local role authenticated;
do $$ declare rid uuid; result jsonb; n int;
begin
  insert into public.recipe_posts(title,category,ingredients,seasoning,steps,author_id,author_name)
  values('회원연동 회귀검증','main','검증재료_'||current_setting('test.review_a'),
    '검증양념_'||current_setting('test.review_a'), E'1. 준비\n* 주의 메모\n2. 조리',auth.uid(),'위조이름')
  returning id into rid;
  perform set_config('test.review_recipe',rid::text,true);
  if (select author_name from public.recipe_posts where id=rid)<>(select nickname from public.member_profiles where user_id=auth.uid())
    then raise exception 'recipe canonical author failed'; end if;
  result:=public.recipe_list_page_v1('검증재료_'||current_setting('test.review_a'),'main',999);
  if (result->>'total_count')::int<>1 or (result->>'page')::int<>1 or (result->'items'->0->>'step_count')::int<>2
    then raise exception 'ingredient search/category/page/step count failed: %',result; end if;
  result:=public.recipe_list_page_v1('검증양념_'||current_setting('test.review_a'),'main',1);
  if (result->>'total_count')::int<>1 then raise exception 'seasoning search failed'; end if;
  if (public.recipe_list_page_v1('검증재료_'||current_setting('test.review_a'),'soup',1)->>'total_count')::int<>0
    then raise exception 'category filtering changed'; end if;
  if (public.recipe_list_page_v1('%_검증'||current_setting('test.review_a'),'main',1)->>'total_count')::int<>0
    then raise exception 'literal search treated as wildcard'; end if;
  insert into public.drink_posts(name,category,kind,body,author_id) values('회원연동 회귀검증','whisky','curious','본문',auth.uid());
  perform public.change_nickname_v1('변경_'||left(auth.uid()::text,8));
  if (select author_name from public.recipe_posts where id=rid)<>'변경_'||left(auth.uid()::text,8)
    then raise exception 'recipe nickname not synced'; end if;
  if exists(select 1 from public.drink_posts where author_id=auth.uid() and author_name<>'변경_'||left(auth.uid()::text,8))
    then raise exception 'old board nickname regression'; end if;
  begin perform public.close_member_account_v1(auth.uid()); raise exception 'member withdrawal RPC exposed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('test.review_b'),true),
  set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.review_b'),'role','authenticated')::text,true);
set local role authenticated;
do $$ declare n int;
begin
  update public.recipe_posts set notes='타인 수정' where id=current_setting('test.review_recipe')::uuid;
  get diagnostics n=row_count; if n<>0 then raise exception 'non-owner update allowed'; end if;
  delete from public.recipe_posts where id=current_setting('test.review_recipe')::uuid;
  get diagnostics n=row_count; if n<>0 then raise exception 'non-owner delete allowed'; end if;
  insert into public.recipe_posts(title,category,ingredients,author_id) values('다른 회원 보존 검증','main','재료',auth.uid());
end $$;
reset role;
select set_config('request.jwt.claim.sub','',true),set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $$ begin
  begin perform public.change_nickname_v1('익명검증'); raise exception 'anonymous nickname allowed'; exception when insufficient_privilege then null; end;
  begin perform public.close_member_account_v1(current_setting('test.review_a')::uuid); raise exception 'anonymous withdrawal exposed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub','',true),set_config('request.jwt.claims','{"role":"service_role"}',true);
set local role service_role;
select public.close_member_account_v1(current_setting('test.review_a')::uuid);
reset role;
do $$ begin
  if exists(select 1 from auth.users where id=current_setting('test.review_a')::uuid) then raise exception 'fixture account remains'; end if;
  if not exists(select 1 from public.recipe_posts where id=current_setting('test.review_recipe')::uuid and author_id is null and author_name='탈퇴한 회원')
    then raise exception 'withdrawal did not retain anonymized recipe'; end if;
  if not exists(select 1 from public.drink_posts where name='회원연동 회귀검증' and author_id is null and author_name='탈퇴한 회원')
    then raise exception 'old board withdrawal regression'; end if;
  if not exists(select 1 from public.recipe_posts where author_id=current_setting('test.review_b')::uuid and title='다른 회원 보존 검증')
    then raise exception 'other member changed'; end if;
end $$;
rollback;
select 'PASS: recipe lifecycle, canonical authors, ingredient/seasoning search, literal matching, pagination, ownership and old-board regression' as result;

-- 운영 데이터 변경 없이 공개 읽기와 작성자 경계를 확인합니다.
begin;
do $setup$
declare u record; claims text;
begin
  for u in select id,email from auth.users where email_confirmed_at is not null and deleted_at is null and not coalesce(is_anonymous,false) order by created_at,id loop
    claims:=jsonb_build_object('sub',u.id,'email',u.email,'role','authenticated')::text;
    perform set_config('request.jwt.claims',claims,true);
    perform set_config('request.jwt.claim.sub',u.id::text,true);
    if private.is_member() and not public.is_admin() then
      perform set_config('app.recipe_test_owner',u.id::text,true);
      perform set_config('app.recipe_test_owner_claims',claims,true);
      return;
    end if;
  end loop;
  raise exception 'verified non-admin member required';
end $setup$;
set local role anon;
do $$ begin
  if (public.recipe_list_page_v1()->>'total_count')::int < 1 then raise exception 'public recipe read failed'; end if;
  begin
    insert into public.recipe_posts(title,category,ingredients) values('권한 검증','main','재료');
    raise exception 'anonymous insert unexpectedly allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000099',true);
set local role authenticated;
do $$ declare n int; begin
  update public.recipe_posts set summary='타인 수정 검증' where author_id=current_setting('app.recipe_test_owner')::uuid and title='콩불';
  get diagnostics n=row_count;
  if n<>0 then raise exception 'non-owner update unexpectedly allowed'; end if;
  delete from public.recipe_posts where author_id=current_setting('app.recipe_test_owner')::uuid and title='콩불';
  get diagnostics n=row_count;
  if n<>0 then raise exception 'non-owner delete unexpectedly allowed'; end if;
  begin
    insert into public.recipe_posts(title,category,ingredients,author_id)
    values('위조 작성자 검증','main','재료',current_setting('app.recipe_test_owner')::uuid);
    raise exception 'forged author insert unexpectedly allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('app.recipe_test_owner'),true) is not null as owner_id_set,set_config('request.jwt.claims',current_setting('app.recipe_test_owner_claims'),true) is not null as owner_claims_set;
set local role authenticated;
do $$ declare v_id uuid; n int; begin
  insert into public.recipe_posts(title,category,ingredients,author_id)
  values('레시피 권한 회귀 검증','main','재료',auth.uid()) returning id into v_id;
  update public.recipe_posts set notes='내 글 수정' where id=v_id;
  get diagnostics n=row_count;
  if n<>1 then raise exception 'owner update failed'; end if;
  begin
    update public.recipe_posts set author_id='00000000-0000-4000-8000-000000000099' where id=v_id;
    raise exception 'author reassignment unexpectedly allowed';
  exception when insufficient_privilege then null; end;
  delete from public.recipe_posts where id=v_id;
  get diagnostics n=row_count;
  if n<>1 then raise exception 'owner delete failed'; end if;
end $$;
rollback;

-- 임시 검증 글만 사용하고 모두 롤백합니다. 실제 레시피 내용은 변경하지 않습니다.
begin;
do $setup$
declare u record; claims text; regular_count integer:=0;
begin
  for u in select id,email from auth.users where email_confirmed_at is not null and deleted_at is null and not coalesce(is_anonymous,false) order by created_at,id loop
    claims:=jsonb_build_object('sub',u.id,'email',u.email,'role','authenticated')::text;
    perform set_config('request.jwt.claims',claims,true);
    perform set_config('request.jwt.claim.sub',u.id::text,true);
    if not private.is_member() then continue; end if;
    if public.is_admin() then
      if nullif(current_setting('app.recipe_test_admin_claims',true),'') is null then
        perform set_config('app.recipe_test_admin_claims',claims,true);
      end if;
    elsif regular_count=0 then
      perform set_config('app.recipe_test_owner_claims',claims,true);
      perform set_config('app.recipe_test_owner',u.id::text,true);
      regular_count:=1;
    elsif regular_count=1 then
      perform set_config('app.recipe_test_other_claims',claims,true);
      perform set_config('app.recipe_test_other',u.id::text,true);
      regular_count:=2;
    end if;
  end loop;
  if regular_count<2 or nullif(current_setting('app.recipe_test_admin_claims',true),'') is null then
    raise exception 'admin and two verified members required for the regression check';
  end if;
end $setup$;

select set_config('request.jwt.claims',current_setting('app.recipe_test_owner_claims'),true) is not null as owner_claims_set,
  set_config('request.jwt.claim.sub',current_setting('app.recipe_test_owner'),true) is not null as owner_id_set;
set local role authenticated;
with fixture as (
  insert into public.recipe_posts(title,category,ingredients,author_id)
  values('관리자 권한 임시 회귀 검증','main','검증용 재료',auth.uid()) returning id
) select set_config('app.recipe_test_post',(select id::text from fixture),true) is not null as fixture_created;
do $owner$
declare n integer;
begin
  update public.recipe_posts set notes='작성자 수정 확인' where id=current_setting('app.recipe_test_post')::uuid;
  get diagnostics n=row_count;
  if n<>1 then raise exception 'owner update failed'; end if;
  begin
    update public.recipe_posts set author_id=current_setting('app.recipe_test_other')::uuid where id=current_setting('app.recipe_test_post')::uuid;
    raise exception 'non-admin author reassignment unexpectedly allowed';
  exception when insufficient_privilege then null;
  end;
end $owner$;
reset role;

select set_config('request.jwt.claims',
  (current_setting('app.recipe_test_other_claims')::jsonb || '{"user_metadata":{"nickname":"관리자","role":"admin"}}'::jsonb)::text,true) is not null as forged_profile_claims_set,
  set_config('request.jwt.claim.sub',current_setting('app.recipe_test_other'),true) is not null as other_id_set;
set local role authenticated;
do $ordinary$
declare n integer;
begin
  if public.is_admin() then raise exception 'nickname or user metadata incorrectly granted admin'; end if;
  update public.recipe_posts set notes='권한 없는 수정' where id=current_setting('app.recipe_test_post')::uuid;
  get diagnostics n=row_count;
  if n<>0 then raise exception 'non-owner update unexpectedly allowed'; end if;
  delete from public.recipe_posts where id=current_setting('app.recipe_test_post')::uuid;
  get diagnostics n=row_count;
  if n<>0 then raise exception 'non-owner delete unexpectedly allowed'; end if;
end $ordinary$;
reset role;

select set_config('request.jwt.claims',current_setting('app.recipe_test_admin_claims'),true) is not null as admin_claims_set,
  set_config('request.jwt.claim.sub',current_setting('app.recipe_test_admin_claims')::jsonb->>'sub',true) is not null as admin_id_set;
set local role authenticated;
do $admin$
declare n integer;
begin
  if not public.is_admin() then raise exception 'registered admin was not recognized'; end if;
  update public.recipe_posts set notes='관리자 수정 확인' where id=current_setting('app.recipe_test_post')::uuid;
  get diagnostics n=row_count;
  if n<>1 then raise exception 'admin update of another author failed'; end if;
  if not exists(select 1 from public.recipe_posts where id=current_setting('app.recipe_test_post')::uuid
    and author_id=current_setting('app.recipe_test_owner')::uuid) then raise exception 'original author changed'; end if;
  delete from public.recipe_posts where id=current_setting('app.recipe_test_post')::uuid;
  get diagnostics n=row_count;
  if n<>1 then raise exception 'admin delete of another author failed'; end if;
end $admin$;
select true as owner_update_passed,true as non_owner_denied,true as forged_metadata_denied,true as admin_update_passed,true as admin_delete_passed;
rollback;

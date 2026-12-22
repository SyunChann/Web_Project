-- 운영 설정과 임시 계정의 모든 변경을 롤백합니다.
begin;
do $$ declare member_id uuid:=gen_random_uuid(); u record; found_admin boolean:=false;
begin
  insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
  values(member_id,member_id||'@example.invalid',now(),jsonb_build_object('nickname','회원_'||left(member_id::text,8),'terms_version','2026-11-18','privacy_version','2026-11-18','is_admin',true));
  perform set_config('test.home_member',member_id::text,true);
  for u in select id,email from auth.users where email_confirmed_at is not null and deleted_at is null loop
    perform set_config('request.jwt.claim.sub',u.id::text,true);
    perform set_config('request.jwt.claims',jsonb_build_object('sub',u.id,'email',u.email,'role','authenticated')::text,true);
    if public.is_admin() and private.is_member() then
      perform set_config('test.home_admin_claims',current_setting('request.jwt.claims'),true);
      perform set_config('test.home_admin',u.id::text,true);
      found_admin:=true; exit;
    end if;
  end loop;
  if not found_admin then raise exception 'verified admin fixture required'; end if;
end $$;
-- Fixture is confined to this transaction, leaving the real selection untouched.
do $$ begin if exists(select 1 from public.home_featured_record) then raise exception 'run with empty selection; existing settings must be preserved'; end if; end $$;
select set_config('request.jwt.claim.sub',current_setting('test.home_member'),true),
 set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.home_member'),'role','authenticated','user_metadata',jsonb_build_object('is_admin',true))::text,true);
set local role authenticated;
do $$ begin
  begin insert into public.home_featured_record(source,record_id) values('reviews','fixture'); raise exception 'member insert allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('test.home_admin'),true),set_config('request.jwt.claims',current_setting('test.home_admin_claims'),true);
set local role authenticated;
insert into public.home_featured_record(source,record_id) values('reviews','fixture');
update public.home_featured_record set source='travel',record_id='fixture-trip' where singleton and record_id in ('fixture','fixture-trip');
do $$ begin
 if not exists(select 1 from public.home_featured_record where source='travel' and record_id='fixture-trip') then raise exception 'admin update failed'; end if;
 begin insert into public.home_featured_record(singleton,source,record_id) values(false,'travel','bad'); raise exception 'second setting allowed'; exception when check_violation then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('test.home_member'),true),set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.home_member'),'role','authenticated')::text,true);
set local role authenticated;
do $$ declare n int; begin
 update public.home_featured_record set record_id='forged' where singleton; get diagnostics n=row_count;
 if n<>0 then raise exception 'member update allowed'; end if;
 delete from public.home_featured_record where singleton; get diagnostics n=row_count;
 if n<>0 then raise exception 'member delete allowed'; end if;
end $$;
reset role;
select set_config('request.jwt.claim.sub','',true),set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $$ begin
 if (select count(*) from public.home_featured_record)<>1 then raise exception 'public read failed'; end if;
 begin delete from public.home_featured_record where record_id='fixture-trip'; raise exception 'anonymous delete allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select set_config('request.jwt.claim.sub',current_setting('test.home_admin'),true),set_config('request.jwt.claims',current_setting('test.home_admin_claims'),true);
set local role authenticated;
delete from public.home_featured_record where singleton;
do $$ begin if exists(select 1 from public.home_featured_record) then raise exception 'admin reset failed'; end if; end $$;
reset role;
rollback;
select 'PASS: public read, verified admin selection/reset, member/metadata-spoof rejection and singleton constraints' as result;

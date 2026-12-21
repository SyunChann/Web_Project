-- 리뷰에서 확인한 레시피 회원 연동·검색 누락을 원자적으로 수정합니다.
begin;
set local lock_timeout = '5s';

CREATE OR REPLACE FUNCTION private.change_nickname(p_nickname text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare member_id uuid:=auth.uid(); t text;
begin
  if not private.is_member() then raise exception 'not authorized' using errcode='42501'; end if;
  if p_nickname is null or p_nickname !~ '^[가-힣A-Za-z0-9_-]{2,16}$' or lower(p_nickname)='탈퇴한회원'
    or (lower(p_nickname) in ('admin','administrator','관리자','운영자') and not public.is_admin())
    then raise exception 'nickname not allowed' using errcode='22023'; end if;
  if exists(select 1 from public.member_profiles where user_id=member_id and nickname=p_nickname) then return; end if;
  if exists(select 1 from public.member_profiles where lower(nickname)=lower(p_nickname) and user_id<>member_id)
    then raise exception 'nickname unavailable' using errcode='23505'; end if;
  update public.member_profiles set nickname=p_nickname where user_id=member_id;
  if not found then raise exception 'profile missing'; end if;
  update auth.users set raw_user_meta_data=coalesce(raw_user_meta_data,'{}')||jsonb_build_object('nickname',p_nickname,'display_name',p_nickname) where auth.users.id=member_id;
  foreach t in array array['reviews','watchlist_items','restaurant_reviews','travel','merchandise_reviews' ,'drink_posts','recipe_posts'] loop
    if to_regclass('public.' || t) is not null then
      execute format('update public.%I set author_name=$1 where author_id=$2',t) using p_nickname,member_id;
    end if;
  end loop;
end $function$;

CREATE OR REPLACE FUNCTION public.close_member_account_v1(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t text;
begin
  if p_user_id is null then raise exception 'user required'; end if;
  foreach t in array array['reviews','watchlist_items','restaurant_reviews','travel','merchandise_reviews' ,'drink_posts','recipe_posts'] loop
    if to_regclass('public.' || t) is not null then
      execute format('update public.%I set author_name=$1,author_id=null where author_id=$2',t) using '탈퇴한 회원',p_user_id;
    end if;
  end loop;
  delete from auth.users where id=p_user_id;
end $function$;

-- 기존 회원·관리자·서비스 역할 경계는 변경하지 않습니다.
revoke all on function private.change_nickname(text) from public, anon;
grant execute on function private.change_nickname(text) to authenticated;
revoke all on function public.close_member_account_v1(uuid) from public, anon, authenticated;
grant execute on function public.close_member_account_v1(uuid) to service_role;

drop trigger if exists canonical_member_author on public.recipe_posts;
create trigger canonical_member_author before insert or update on public.recipe_posts
for each row execute function private.canonical_author();

-- 예전에 저장된 작성자명만 현재 프로필과 맞춥니다. 본문·작성자 ID는 보존합니다.
update public.recipe_posts r set author_name=p.nickname
from public.member_profiles p
where r.author_id=p.user_id and r.author_name is distinct from p.nickname;
update public.recipe_posts set author_name='탈퇴한 회원'
where author_id is null and author_name is distinct from '탈퇴한 회원';

CREATE OR REPLACE FUNCTION public.recipe_list_page_v1(p_query text DEFAULT ''::text, p_category text DEFAULT ''::text, p_page integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  with filtered as materialized (
    select id,title,category,summary,servings,author_name,created_at,
      left(ingredients,180) as ingredient_preview,
      case when btrim(steps)='' then 0
        when btrim(steps) ~ '^[0-9]+[[:space:]]*[.)．]' then
          (select count(*)::integer from regexp_split_to_table(steps, chr(10)) s where btrim(s) ~ '^[0-9]+[[:space:]]*[.)．]')
        else (select count(*)::integer from regexp_split_to_table(steps, chr(10)) s where btrim(s)<>'') end as step_count
    from public.recipe_posts
    where (coalesce(btrim(p_query),'')=''
      or strpos(lower(title),lower(left(btrim(p_query),80)))>0
      or strpos(lower(ingredients),lower(left(btrim(p_query),80)))>0
      or strpos(lower(seasoning),lower(left(btrim(p_query),80)))>0)
      and (coalesce(p_category,'')='' or category=p_category)
  ), info as (
    select count(*)::integer as total_count from filtered
  ), bounds as (
    select total_count, least(greatest(coalesce(p_page,1),1),greatest(1,(total_count+11)/12)) as page from info
  ), items as (
    select f.* from filtered f order by created_at desc,id desc limit 12 offset (select (page-1)*12 from bounds)
  )
  select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(i) order by i.created_at desc,i.id desc) from items i),'[]'::jsonb),
    'total_count',total_count,'page',page) from bounds;
$function$;

revoke all on function public.recipe_list_page_v1(text,text,integer) from public;
grant execute on function public.recipe_list_page_v1(text,text,integer) to anon, authenticated, service_role;
notify pgrst, 'reload schema';
commit;

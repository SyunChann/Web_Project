-- 번호가 있는 조리법의 주의사항은 새 단계로 세지 않습니다.
begin;
create or replace function public.recipe_list_page_v1(p_query text default '', p_category text default '', p_page integer default 1)
returns jsonb language sql stable security invoker set search_path='' as $$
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
$$;
commit;

-- 여행 목록만 분리해 실제 여행 기간으로 정렬합니다. 원본 RLS와 검색·묶음 규칙은 유지합니다.
begin;
create or replace function public.travel_list_page_v2(
  p_query text default '', p_scope text default 'overseas', p_category text default 'all',
  p_sort text default 'travel-desc', p_page integer default 1
) returns jsonb language sql stable security invoker set search_path='' as $function$
with base as (
  select t.*,stops.total as itinerary_count,
    coalesce(stops.first_day,t.visited_at) as row_start,
    coalesce(stops.last_day,t.visited_at) as row_end,
    case when stops.total>0 or coalesce(t.trip_title,'')='' then jsonb_build_array('single',t.id)
      else jsonb_build_array('legacy',coalesce(t.author_id::text,''),t.trip_title,to_char(t.created_at at time zone 'UTC','YYYY-MM-DD')) end as group_key
  from public.travel t
  cross join lateral (
    select count(*)::integer as total,min(valid_day) as first_day,max(valid_day) as last_day from (
      select case
        when (e->>'visitedAt') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          and pg_input_is_valid(e->>'visitedAt','date')
        then (e->>'visitedAt')::date end as valid_day
      from jsonb_array_elements(case when jsonb_typeof(t.itinerary)='array' then t.itinerary else '[]'::jsonb end)e
      where jsonb_typeof(e)='object' and jsonb_typeof(e->'storeName')='string' and btrim(e->>'storeName')<>''
        and jsonb_typeof(e->'visitedAt')='string' and e->>'visitedAt'<>''
    ) valid_stops
  ) stops
  where coalesce(t.scope,'overseas')=coalesce(p_scope,'overseas')
    and (coalesce(p_category,'all')='all' or t.category=p_category)
), ranged as (
  select *,min(row_start) over(partition by group_key) as travel_start,
    max(row_end) over(partition by group_key) as travel_end from base
), matched as (
  select * from ranged where strpos(lower(concat_ws(' ',nullif(title,''),nullif(store_name,''),nullif(trip_title,''),
    case category when 'korea' then '한국' when 'japan' then '일본' when 'china' then '중국' else '기타' end,
    nullif(address,''),nullif(summary,''),nullif(review,''))),lower(left(coalesce(p_query,''),500)))>0
), grouped as (
  select *,row_number() over(partition by group_key order by
    case when p_sort='rating-desc' then rating end desc nulls last,created_at desc,title,id) as member_rank,
    case when itinerary_count>0 then itinerary_count else count(*) over(partition by group_key)::integer end as place_count
  from matched
), filtered as (
  select id,scope,title,trip_title,store_name,category,city,address,place_id,rating,visited_at,visited_time,
    thumbnail,thumbnail_alt,left(summary,600) as summary,author_id,author_name,created_at,updated_at,
    place_count,travel_start,travel_end
  from grouped where member_rank=1
), numbered as (
  select *,row_number() over(order by
    case when coalesce(p_sort,'travel-desc')='travel-desc' then travel_start end desc nulls last,
    case when p_sort='rating-desc' then rating end desc nulls last,
    created_at desc,title,id) as row_num
  from filtered
), stats as (
  select count(*)::integer as total from filtered
), bounds as (
  select total,least(greatest(1,least(10000,coalesce(p_page,1))),greatest(1,(total+8)/9)) as page from stats
)
select jsonb_build_object('total_count',b.total,'page',b.page,'items',
  coalesce((select jsonb_agg(to_jsonb(n)-'row_num' order by n.row_num)
    from numbered n where n.row_num>(b.page-1)*9 and n.row_num<=b.page*9),'[]'::jsonb)) from bounds b;
$function$;
revoke all on function public.travel_list_page_v2(text,text,text,text,integer) from public;
grant execute on function public.travel_list_page_v2(text,text,text,text,integer) to anon,authenticated,service_role;
notify pgrst,'reload schema';
commit;

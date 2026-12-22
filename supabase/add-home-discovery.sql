-- 전체 공개 기록에서 작은 후보군만 반환합니다. 원본의 RLS를 따르는 읽기 전용 함수입니다.
begin;
create or replace function public.home_discovery_pool_v1()
returns jsonb language sql volatile security invoker set search_path='' as $function$
with
review_sample as (
  select 'reviews'::text as source,jsonb_build_object('id',id,'title',title,'created_at',created_at,'thumbnail',thumbnail,'rating',rating,'type',type) as record
  from public.reviews order by random() limit 12
),
watchlist_sample as (
  select 'watchlist'::text as source,jsonb_build_object('id',id,'title',title,'created_at',created_at,'thumbnail',thumbnail,'type',type) as record
  from public.watchlist_items order by random() limit 12
),
merchandise_sample as (
  select 'merchandise'::text as source,jsonb_build_object('id',id,'title',title,'created_at',created_at,'thumbnail',thumbnail,'rating',rating) as record
  from public.merchandise_reviews order by random() limit 12
),
restaurant_sample as (
  select 'restaurants'::text as source,jsonb_build_object('id',id,'title',title,'created_at',created_at,'thumbnail',thumbnail,'rating',rating,'scope',scope) as record
  from public.restaurant_reviews order by random() limit 12
),
travel_keys as (
  select t.id,t.title,t.trip_title,t.created_at,t.thumbnail,t.scope,
    case when coalesce(t.trip_title,'')='' or exists(
      select 1 from jsonb_array_elements(case when jsonb_typeof(t.itinerary)='array' then t.itinerary else '[]'::jsonb end) e
      where jsonb_typeof(e)='object' and jsonb_typeof(e->'storeName')='string' and btrim(e->>'storeName')<>''
        and jsonb_typeof(e->'visitedAt')='string' and e->>'visitedAt'<>''
    ) then jsonb_build_array('single',t.id)
      else jsonb_build_array('legacy',coalesce(t.scope,'overseas'),coalesce(t.author_id::text,''),t.trip_title,to_char(t.created_at at time zone 'UTC','YYYY-MM-DD')) end as group_key
  from public.travel t
),
travel_groups as (
  select *,row_number() over(partition by group_key order by created_at desc,title,id) as member_rank
  from travel_keys
),
travel_sample as (
  select 'travel'::text as source,jsonb_build_object('id',id,'title',title,'trip_title',trip_title,'created_at',created_at,'thumbnail',thumbnail,'scope',scope) as record
  from travel_groups where member_rank=1 order by random() limit 12
),
drink_sample as (
  select 'drinks'::text as source,jsonb_build_object('id',id::text,'name',name,'created_at',created_at,'images',images[1:1],'rating',rating,'category',category,'kind',kind) as record
  from public.drink_posts order by random() limit 12
),
samples as (
  select * from review_sample union all select * from watchlist_sample
  union all select * from merchandise_sample union all select * from restaurant_sample
  union all select * from travel_sample union all select * from drink_sample
)
select coalesce(jsonb_agg(jsonb_build_object('source',source,'record',record)),'[]'::jsonb) from samples;
$function$;
revoke all on function public.home_discovery_pool_v1() from public;
grant execute on function public.home_discovery_pool_v1() to anon,authenticated,service_role;
notify pgrst,'reload schema';
commit;

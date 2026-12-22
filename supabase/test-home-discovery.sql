-- 운영 게시글은 읽기만 하며 후보 선정의 상세 동작은 임시 자료로 검증합니다.
begin;
create temporary table discovery_reviews as select * from public.reviews with no data;
create temporary table discovery_watchlist_items as select * from public.watchlist_items with no data;
create temporary table discovery_merchandise_reviews as select * from public.merchandise_reviews with no data;
create temporary table discovery_restaurant_reviews as select * from public.restaurant_reviews with no data;
create temporary table discovery_travel as select * from public.travel with no data;
create temporary table discovery_drink_posts as select * from public.drink_posts with no data;

insert into discovery_reviews(id,title,type,created_at,thumbnail,rating)
values('very-old','오래된 글','movie','2000-01-01','/library-images/old.webp',0),
('newest','새 글','movie','2026-12-22','/library-images/new.webp',4);
insert into discovery_travel(id,title,trip_title,created_at,scope,itinerary)
values('legacy-old','이전 장소','같은 여행','2026-01-01 01:00Z','overseas','[]'),
('legacy-new','최근 장소','같은 여행','2026-01-01 02:00Z','overseas','[]'),
('single-one','한 여행','같은 여행','2026-01-01 03:00Z','overseas','[{"storeName":"장소","visitedAt":"2026-01-01"}]'),
('single-two','다른 여행','같은 여행','2026-01-01 04:00Z','overseas','[{"storeName":"장소","visitedAt":"2026-01-01"}]');
insert into discovery_drink_posts(id,name,created_at,images,category,kind)
values(gen_random_uuid(),'한 잔','2020-01-01',array['owner/first.webp','owner/second.webp'],'whisky','curious');

do $$ declare definition text; table_name text; result jsonb;
begin
  select pg_get_functiondef('public.home_discovery_pool_v1()'::regprocedure) into definition;
  definition:=replace(definition,'public.home_discovery_pool_v1','pg_temp.home_discovery_fixture_v1');
  foreach table_name in array array['reviews','watchlist_items','merchandise_reviews','restaurant_reviews','travel','drink_posts'] loop
    definition:=replace(definition,'public.'||table_name,'pg_temp.discovery_'||table_name);
  end loop;
  execute definition;
  result:=pg_temp.home_discovery_fixture_v1();
  if not exists(select 1 from jsonb_array_elements(result) e where e->>'source'='reviews' and e->'record'->>'id'='very-old') then raise exception 'older records excluded'; end if;
  if (select count(*) from jsonb_array_elements(result) e where e->>'source'='travel')<>3 then raise exception 'trip grouping lost'; end if;
  if exists(select 1 from jsonb_array_elements(result) e where e->'record'->>'id'='legacy-old') then raise exception 'legacy stop duplicated'; end if;
  if exists(select 1 from jsonb_array_elements(result) e where e->>'source'='drinks' and jsonb_array_length(e->'record'->'images')<>1) then raise exception 'extra drink photos exposed'; end if;
  insert into discovery_reviews(id,title,type,created_at) select 'extra-'||n,'추가 글','movie',now() from generate_series(1,100)n;
  result:=pg_temp.home_discovery_fixture_v1();
  if (select count(*) from jsonb_array_elements(result) e where e->>'source'='reviews')<>12 then raise exception 'candidate bound lost'; end if;
end $$;
select set_config('request.jwt.claim.sub','',true),set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $$ declare result jsonb:=public.home_discovery_pool_v1(); begin
  if jsonb_typeof(result)<>'array' or jsonb_array_length(result)>72 then raise exception 'invalid public pool'; end if;
  if exists(select 1 from jsonb_array_elements(result)e group by e->>'source' having count(*)>12) then raise exception 'per-source bound lost'; end if;
  if exists(select 1 from jsonb_array_elements(result)e where (e->'record') ?| array['author_id','author_name','body','review','summary','itinerary']) then raise exception 'private or full body fields returned'; end if;
end $$;
reset role;
do $$ begin
 if (select prosecdef from pg_proc where oid='public.home_discovery_pool_v1()'::regprocedure) then raise exception 'must use caller RLS'; end if;
end $$;
rollback;
select 'PASS: older records, trip grouping, bounded metadata, first drink photo, anonymous read and invoker security' as result;

-- 임시 자료와 함수만 만들며 모두 롤백합니다.
begin;
create temporary table qa_travel_dates as select * from public.travel with no data;
insert into qa_travel_dates(id,title,trip_title,store_name,scope,category,created_at,visited_at,itinerary,rating,review,summary)
values
('written-late','늦게 작성','과거 여행','A','overseas','japan','2026-12-22','2020-01-01','[]',5,'검색 메모',''),
('legacy-start','장소 A','묶음 여행','A','overseas','japan','2026-11-01 01:00Z','2026-07-10','[]',3,'첫 장소',''),
('legacy-end','장소 B','묶음 여행','B','overseas','japan','2026-11-01 02:00Z','2026-07-13','[]',4,'끝 장소 전용검색',''),
('modern','동선 여행','최신 여행','C','overseas','japan','2026-01-01','2026-12-20','[{"storeName":"A","visitedAt":"2026-12-20"},{"storeName":"B","visitedAt":"2027-01-02"},{"storeName":"bad","visitedAt":"2026-02-31"}]',2,'메모',''),
('one-day','당일 여행',null,'D','overseas','japan','2026-02-01','2026-08-01','[]',1,'메모',''),
('undated','날짜 없음',null,'E','overseas','japan','2026-12-30',null,'[{"storeName":"bad","visitedAt":"not-a-date"}]',0,'메모',''),
('domestic','국내 여행',null,'F','domestic','korea','2026-12-31','2027-01-01','[]',0,'메모','');
do $$ begin
 execute replace(replace(pg_get_functiondef('public.travel_list_page_v2(text,text,text,text,integer)'::regprocedure),
  'public.travel_list_page_v2','pg_temp.qa_travel_date_list'),'public.travel','pg_temp.qa_travel_dates');
end $$;
do $$ declare result jsonb; item jsonb; begin
 result:=pg_temp.qa_travel_date_list();
 if (result->>'total_count')::integer<>5 then raise exception 'group count or scope failed: %',result; end if;
 if result->'items'->0->>'id'<>'modern' then raise exception 'trip date must precede creation date'; end if;
 if result->'items'->4->>'id'<>'undated' then raise exception 'missing dates must be last'; end if;
 if result->'items'->0->>'travel_start'<>'2026-12-20' or result->'items'->0->>'travel_end'<>'2027-01-02' then raise exception 'modern full period or invalid date handling failed'; end if;
 select e into item from jsonb_array_elements(result->'items')e where e->>'trip_title'='묶음 여행';
 if item->>'travel_start'<>'2026-07-10' or item->>'travel_end'<>'2026-07-13' or (item->>'place_count')::integer<>2 then raise exception 'legacy trip range failed'; end if;
 result:=pg_temp.qa_travel_date_list(p_query=>'전용검색');
 if result->'items'->0->>'travel_start'<>'2026-07-10' or result->'items'->0->>'travel_end'<>'2026-07-13' then raise exception 'search narrowed actual trip range'; end if;
 result:=pg_temp.qa_travel_date_list(p_sort=>'created-desc');
 if result->'items'->0->>'id'<>'undated' then raise exception 'explicit creation sort lost'; end if;
 result:=pg_temp.qa_travel_date_list(p_sort=>'rating-desc');
 if result->'items'->0->>'id'<>'written-late' then raise exception 'rating sort lost'; end if;
 result:=pg_temp.qa_travel_date_list(p_scope=>'domestic');
 if (result->>'total_count')::integer<>1 or result->'items'->0->>'id'<>'domestic' then raise exception 'domestic scope lost'; end if;
 insert into qa_travel_dates(id,title,store_name,scope,category,created_at,visited_at,itinerary,rating,review,summary)
 select 'page-'||n,'추가 여행','G','overseas','japan','2020-01-01'::timestamptz,('2026-09-01'::date+n),'[]'::jsonb,0,'','' from generate_series(1,12)n;
 result:=pg_temp.qa_travel_date_list(p_page=>2);
 if (result->>'total_count')::integer<>17 or jsonb_array_length(result->'items')<>8 then raise exception 'date order pagination failed'; end if;
 if result->'items'->0->>'id'<>'page-4' then raise exception 'must sort before page slicing: %',result; end if;
 result:=pg_temp.qa_travel_date_list(p_page=>9999);
 if (result->>'page')::integer<>2 then raise exception 'page clamp failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','',true),set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
select jsonb_typeof(public.travel_list_page_v2())='object' as public_read_passed;
reset role;
do $$ begin
 if (select prosecdef from pg_proc where oid='public.travel_list_page_v2(text,text,text,text,integer)'::regprocedure) then raise exception 'caller RLS required'; end if;
end $$;
rollback;
select 'PASS: itinerary and legacy periods, start-date order, search, missing/invalid dates, pagination, creation/rating options and public invoker access' as result;

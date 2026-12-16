-- 출시일 기준 월요일~일요일 주차 집계. 원래 테이블의 RLS/권한을 그대로 사용합니다.
create or replace function public.jp_convenience_release_weeks_v1(
  p_chain text default null,
  p_query text default null
)
returns table (week_start date, item_count bigint, collected_at timestamptz)
language sql stable security invoker
set search_path = ''
as $$
  select date_trunc('week', item.release_date::timestamp)::date,
         count(*), max(item.collected_at)
  from public.jp_convenience_new_items as item
  where (nullif(p_chain, '') is null or item.chain = p_chain)
    and (nullif(btrim(p_query), '') is null
         or strpos(lower(item.product_name), lower(left(btrim(p_query), 80))) > 0)
  group by 1
  order by 1 desc nulls last;
$$;
revoke all on function public.jp_convenience_release_weeks_v1(text, text) from public;
grant execute on function public.jp_convenience_release_weeks_v1(text, text)
  to anon, authenticated, service_role;

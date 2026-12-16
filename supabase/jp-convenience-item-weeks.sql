-- 발매일이 있으면 발매 주차, 없으면 일본 시간 기준 수집 주차로 묶습니다.
-- 기존 release_date와 collected_at 값은 변경하지 않습니다.
create or replace function public.jp_convenience_item_weeks_v1(
  p_chain text default null,
  p_query text default null
)
returns table (week_start date, item_count bigint, collected_at timestamptz)
language sql stable security invoker
set search_path = ''
as $$
  select date_trunc('week', coalesce(
           item.release_date, (item.collected_at at time zone 'Asia/Tokyo')::date
         )::timestamp)::date,
         count(*), max(item.collected_at)
  from public.jp_convenience_new_items as item
  where (nullif(p_chain, '') is null or item.chain = p_chain)
    and (nullif(btrim(p_query), '') is null
         or strpos(lower(item.product_name), lower(left(btrim(p_query), 80))) > 0)
  group by 1
  order by 1 desc;
$$;
revoke all on function public.jp_convenience_item_weeks_v1(text, text) from public;
grant execute on function public.jp_convenience_item_weeks_v1(text, text)
  to anon, authenticated, service_role;

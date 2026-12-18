-- 운영 자료는 바꾸지 않고 새 서비스 저장·집계와 공개 접근 차단을 검증합니다.
begin;
set local role service_role;
do $test$
declare service_id text; result jsonb;
begin
  foreach service_id in array array['recipes-read','recipes-save','recipes-delete','japan-convenience','chicken-prices']
  loop
    perform public.record_api_observations_v1(jsonb_build_array(jsonb_build_object(
      'service', service_id, 'state', 'empty', 'checked_at', now(), 'duration_ms', 1)));
    if not exists(select 1 from public.api_service_health where service = service_id) then
      raise exception '새 서비스 기록 누락: %', service_id;
    end if;
  end loop;
  result := public.get_api_operation_stats_v1();
  if (select count(distinct row->>'service') from jsonb_array_elements(result->'daily') row
      where row->>'service' in ('recipes-read','recipes-save','recipes-delete','japan-convenience','chicken-prices')) <> 5 then
    raise exception '새 서비스 통계 누락';
  end if;
  if has_table_privilege('anon','public.api_service_observations','SELECT')
    or has_table_privilege('authenticated','public.api_service_health','INSERT')
    or has_function_privilege('anon','public.record_api_observations_v1(jsonb)','EXECUTE') then
    raise exception '모니터링 공개 접근 권한 오류';
  end if;
end;
$test$;
rollback;

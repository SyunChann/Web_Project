-- 기존 운영 기록과 권한은 유지하고 허용 서비스만 확장합니다.
begin;
alter table public.api_service_health drop constraint api_service_health_service_check;
alter table public.api_service_health add constraint api_service_health_service_check check (service in ('icn-flights','icn-t1','icn-t2','exchange-koreaexim','exchange-ecb','toss','naver-shopping','lck-official','lck-naver','anilist','recipes-read','recipes-save','recipes-delete','japan-convenience','chicken-prices'));
alter table public.api_service_observations drop constraint api_service_observations_service_check;
alter table public.api_service_observations add constraint api_service_observations_service_check check (service in ('icn-flights','icn-t1','icn-t2','exchange-koreaexim','exchange-ecb','toss','naver-shopping','lck-official','lck-naver','anilist','recipes-read','recipes-save','recipes-delete','japan-convenience','chicken-prices'));
commit;

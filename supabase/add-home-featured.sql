-- 공개 글의 메인 대표 노출 설정. 본문·이미지·개인정보는 복제하지 않습니다.
begin;
create table public.home_featured_record (
  singleton boolean primary key default true check (singleton),
  source text not null check (source in ('reviews','watchlist','merchandise','restaurants','travel','drinks')),
  record_id text not null check (char_length(record_id) between 1 and 200),
  updated_at timestamptz not null default now()
);
alter table public.home_featured_record enable row level security;
revoke all on public.home_featured_record from anon,authenticated;
grant select on public.home_featured_record to anon,authenticated;
grant insert,update,delete on public.home_featured_record to authenticated;
create policy "home selection public read" on public.home_featured_record
for select to anon,authenticated using (true);
create policy "home selection admin insert" on public.home_featured_record
for insert to authenticated with check ((select private.is_member()) and (select public.is_admin()));
create policy "home selection admin update" on public.home_featured_record
for update to authenticated
using ((select private.is_member()) and (select public.is_admin()))
with check ((select private.is_member()) and (select public.is_admin()));
create policy "home selection admin delete" on public.home_featured_record
for delete to authenticated using ((select private.is_member()) and (select public.is_admin()));
notify pgrst,'reload schema';
commit;

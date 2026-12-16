-- 일본 편의점 신상품: 공개 읽기만 허용하고 수집기 권한은 유지합니다.
alter table public.jp_convenience_new_items enable row level security;
revoke insert, update, delete, truncate, references, trigger
  on public.jp_convenience_new_items from anon, authenticated;
grant select on public.jp_convenience_new_items to anon, authenticated;
do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public'
      and tablename = 'jp_convenience_new_items'
      and policyname = 'jp_convenience_new_items_public_read'
  ) then
    create policy jp_convenience_new_items_public_read
      on public.jp_convenience_new_items for select
      to anon, authenticated using (true);
  end if;
end $$;

-- Read-only public price feed. Existing collection uses postgres/service_role.
alter table public.chicken_breast_prices enable row level security;
grant select on public.chicken_breast_prices to anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.chicken_breast_prices from anon, authenticated;
drop policy if exists chicken_prices_public_read on public.chicken_breast_prices;
create policy chicken_prices_public_read on public.chicken_breast_prices for select to anon, authenticated using (true);
create index if not exists chicken_prices_snapshot_order on public.chicken_breast_prices (collected_at desc, price_per_100g asc nulls last, price_krw, id);

-- 요리 레시피 게시판. 공개 읽기, 작성자 또는 기존 관리자의 수정·삭제.
begin;
create table public.recipe_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  category text not null check (category in ('main','soup','side','sauce','basic')),
  summary text not null default '' check (char_length(summary) <= 200),
  servings text not null default '' check (char_length(servings) <= 60),
  ingredients text not null default '' check (char_length(ingredients) <= 10000),
  seasoning text not null default '' check (char_length(seasoning) <= 10000),
  steps text not null default '' check (char_length(steps) <= 20000),
  notes text not null default '' check (char_length(notes) <= 10000),
  author_id uuid references auth.users(id) on delete set null,
  author_name text not null default '요리 친구' check (char_length(btrim(author_name)) between 1 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (length(btrim(ingredients)) + length(btrim(seasoning)) + length(btrim(steps)) > 0)
);
create index recipe_posts_created_idx on public.recipe_posts (created_at desc, id desc);
create index recipe_posts_category_idx on public.recipe_posts (category, created_at desc, id desc);
create index recipe_posts_author_idx on public.recipe_posts (author_id);
alter table public.recipe_posts enable row level security;
revoke all on public.recipe_posts from anon, authenticated;
grant select on public.recipe_posts to anon, authenticated;
grant insert, update, delete on public.recipe_posts to authenticated;
create policy "recipes public read" on public.recipe_posts for select to anon, authenticated using (true);
create policy "recipes own insert" on public.recipe_posts for insert to authenticated
  with check ((select private.is_member()) and author_id=(select auth.uid()));
create policy "recipes own update" on public.recipe_posts for update to authenticated
  using ((select private.is_member()) and ((select public.is_admin()) or author_id=(select auth.uid())))
  with check ((select private.is_member()) and ((select public.is_admin()) or author_id=(select auth.uid())));
create policy "recipes own delete" on public.recipe_posts for delete to authenticated
  using ((select private.is_member()) and ((select public.is_admin()) or author_id=(select auth.uid())));
create trigger canonical_member_author before insert or update on public.recipe_posts
for each row execute function private.canonical_author();
create function public.recipe_list_page_v1(p_query text default '', p_category text default '', p_page integer default 1)
returns jsonb language sql stable security invoker set search_path='' as $$
  with filtered as materialized (
    select id,title,category,summary,servings,author_name,created_at,
      left(ingredients,180) as ingredient_preview,
      case when btrim(steps)='' then 0
        when btrim(steps) ~ '^[0-9]+[[:space:]]*[.)．]' then
          (select count(*)::integer from regexp_split_to_table(steps, chr(10)) s where btrim(s) ~ '^[0-9]+[[:space:]]*[.)．]')
        else (select count(*)::integer from regexp_split_to_table(steps, chr(10)) s where btrim(s)<>'') end as step_count
    from public.recipe_posts
    where (coalesce(btrim(p_query),'')=''
      or strpos(lower(title),lower(left(btrim(p_query),80)))>0
      or strpos(lower(ingredients),lower(left(btrim(p_query),80)))>0
      or strpos(lower(seasoning),lower(left(btrim(p_query),80)))>0)
      and (coalesce(p_category,'')='' or category=p_category)
  ), info as (
    select count(*)::integer as total_count from filtered
  ), bounds as (
    select total_count, least(greatest(coalesce(p_page,1),1),greatest(1,(total_count+11)/12)) as page from info
  ), items as (
    select f.* from filtered f order by created_at desc,id desc limit 12 offset (select (page-1)*12 from bounds)
  )
  select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(i) order by i.created_at desc,i.id desc) from items i),'[]'::jsonb),
    'total_count',total_count,'page',page) from bounds;
$$;
revoke all on function public.recipe_list_page_v1(text,text,integer) from public;
grant execute on function public.recipe_list_page_v1(text,text,integer) to anon, authenticated, service_role;
commit;

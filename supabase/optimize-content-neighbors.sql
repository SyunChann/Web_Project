-- Additive, RLS-preserving neighbor lookups. No content rows are changed.
create or replace function public.archive_neighbors_v1(p_section text,p_id text)
returns jsonb language plpgsql stable security invoker set search_path = '' as $fn$
declare target_table text; projection text; anchor_projection text := 'id,created_at'; result jsonb; scope_filter text := '';
begin
 case p_section
 when 'reviews' then target_table := 'reviews'; projection := 't.id,t.title,t.type,t.rating,t.created_at,t.thumbnail,t.thumbnail_alt';
 when 'merchandise' then target_table := 'merchandise_reviews'; projection := 't.id,t.title,t.category,t.rating,t.created_at,t.thumbnail,t.thumbnail_alt';
 when 'restaurants' then target_table := 'restaurant_reviews'; projection := 't.id,t.scope,t.title,t.store_name,t.category,t.rating,t.created_at,t.thumbnail,t.thumbnail_alt';
 when 'watchlist' then target_table := 'watchlist_items'; projection := 't.id,t.title,t.type,t.status,t.release_label,t.created_at,t.thumbnail,t.thumbnail_alt';
 else return jsonb_build_object('previous',null,'next',null);
 end case;
 if p_section='restaurants' then anchor_projection := 'id,created_at,scope'; scope_filter := ' and coalesce(t.scope,''domestic'') = coalesce(c.scope,''domestic'')'; end if;
 execute format(
 'with current_item as (select %s from public.%I where id=$1),
 older as (select %s from public.%I t cross join current_item c where (t.created_at<c.created_at or (t.created_at=c.created_at and t.id>c.id)) %s order by t.created_at desc,t.id asc limit 1),
 newer as (select %s from public.%I t cross join current_item c where (t.created_at>c.created_at or (t.created_at=c.created_at and t.id<c.id)) %s order by t.created_at asc,t.id desc limit 1)
 select jsonb_build_object(''previous'',(select to_jsonb(older) from older),''next'',(select to_jsonb(newer) from newer))',
 anchor_projection,target_table,projection,target_table,scope_filter,projection,target_table,scope_filter)
 into result using p_id;
 return result;
end $fn$;
revoke all on function public.archive_neighbors_v1(text,text) from public;
grant execute on function public.archive_neighbors_v1(text,text) to anon,authenticated;
create index if not exists reviews_created_id_nav_idx on public.reviews(created_at desc,id asc);
create index if not exists merchandise_created_id_nav_idx on public.merchandise_reviews(created_at desc,id asc);
create index if not exists restaurants_scope_created_id_nav_idx on public.restaurant_reviews((coalesce(scope,'domestic')),created_at desc,id asc);

-- 여행 묶음의 수정·삭제를 한 트랜잭션으로 처리합니다. 기존 RLS와 작성자 권한을 유지합니다.
begin;
create or replace function public.manage_travel_v1(p_id text, p_payload jsonb default null, p_delete boolean default false)
returns text[] language plpgsql security invoker set search_path='' as $function$
declare
  target public.travel%rowtype;
  updated public.travel%rowtype;
  affected_ids text[];
  changed integer;
begin
  if not private.is_member() then raise exception '여행 기록을 관리할 권한이 없습니다.' using errcode='42501'; end if;
  select * into target from public.travel where id=p_id for update;
  if not found then raise exception '여행 기록을 찾을 수 없습니다.' using errcode='P0002'; end if;
  if not (public.is_admin() or coalesce(target.author_id=auth.uid(),false)) then
    raise exception '여행 기록을 관리할 권한이 없습니다.' using errcode='42501';
  end if;
  affected_ids:=array[p_id];
  -- 목록과 같은 작성자·제목·UTC 작성일의 예전 장소 행만 묶습니다.
  if coalesce(target.scope,'overseas')='overseas' and coalesce(target.trip_title,'')<>'' and not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(target.itinerary)='array' then target.itinerary else '[]'::jsonb end) e where jsonb_typeof(e)='object' and jsonb_typeof(e->'storeName')='string' and btrim(e->>'storeName')<>'' and jsonb_typeof(e->'visitedAt')='string' and e->>'visitedAt'<>'') then
    select array_agg(locked.id order by locked.id) into affected_ids from (
      select t.id from public.travel t
      where t.author_id is not distinct from target.author_id and t.trip_title=target.trip_title
        and (t.created_at at time zone 'UTC')::date=(target.created_at at time zone 'UTC')::date
        and coalesce(t.scope,'overseas')=coalesce(target.scope,'overseas')
        and not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(t.itinerary)='array' then t.itinerary else '[]'::jsonb end) e where jsonb_typeof(e)='object' and jsonb_typeof(e->'storeName')='string' and btrim(e->>'storeName')<>'' and jsonb_typeof(e->'visitedAt')='string' and e->>'visitedAt'<>'')
      order by t.id for update
    ) locked;
  end if;
  if p_delete then
    delete from public.travel where id=any(affected_ids);
    get diagnostics changed=row_count;
    if changed<>cardinality(affected_ids) then raise exception '여행 묶음을 삭제하지 못했습니다.'; end if;
  else
    if p_payload is null or jsonb_typeof(p_payload)<>'object' then raise exception '수정 정보를 확인해 주세요.' using errcode='22023'; end if;
    if exists(select 1 from jsonb_object_keys(p_payload) k where k<>all(array['scope','trip_title','title','store_name','category','city','address','latitude','longitude','place_id','map_url','has_parking','rating','visited_at','visited_time','thumbnail','thumbnail_alt','summary','review','itinerary'])) then
      raise exception '수정할 수 없는 항목입니다.' using errcode='22023';
    end if;
    updated:=jsonb_populate_record(target,p_payload);
    update public.travel set
      scope=updated.scope,
      trip_title=updated.trip_title,
      title=updated.title,
      store_name=updated.store_name,
      category=updated.category,
      city=updated.city,
      address=updated.address,
      latitude=updated.latitude,
      longitude=updated.longitude,
      place_id=updated.place_id,
      map_url=updated.map_url,
      has_parking=updated.has_parking,
      rating=updated.rating,
      visited_at=updated.visited_at,
      visited_time=updated.visited_time,
      thumbnail=updated.thumbnail,
      thumbnail_alt=updated.thumbnail_alt,
      summary=updated.summary,
      review=updated.review,
      itinerary=updated.itinerary,updated_at=now()
    where id=p_id;
    if not found then raise exception '여행 기록을 수정하지 못했습니다.'; end if;
    -- 장소 목록으로 변환할 때만 예전 묶음의 나머지 행을 제거합니다.
    if p_payload ? 'itinerary' and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(updated.itinerary)='array' then updated.itinerary else '[]'::jsonb end) e where jsonb_typeof(e)='object' and jsonb_typeof(e->'storeName')='string' and btrim(e->>'storeName')<>'' and jsonb_typeof(e->'visitedAt')='string' and e->>'visitedAt'<>'') then
      delete from public.travel where id=any(affected_ids) and id<>p_id;
      get diagnostics changed=row_count;
      if changed<>cardinality(affected_ids)-1 then raise exception '여행 묶음을 통합하지 못했습니다.'; end if;
    end if;
  end if;
  return affected_ids;
end $function$;
revoke all on function public.manage_travel_v1(text,jsonb,boolean) from public,anon;
grant execute on function public.manage_travel_v1(text,jsonb,boolean) to authenticated;
notify pgrst,'reload schema';
commit;

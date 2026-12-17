-- 기존 관리자 판정 규칙을 레시피 수정·삭제에도 적용합니다.
begin;
alter policy "recipes own update" on public.recipe_posts
  using ((select private.is_member()) and ((select public.is_admin()) or author_id=(select auth.uid())))
  with check ((select private.is_member()) and ((select public.is_admin()) or author_id=(select auth.uid())));
alter policy "recipes own delete" on public.recipe_posts
  using ((select private.is_member()) and ((select public.is_admin()) or author_id=(select auth.uid())));
commit;

begin;
-- Replace only legacy Google photo URLs of these overseas restaurant records.
-- User uploads, review text, scores, coordinates and map links are retained.
update public.restaurant_reviews
set thumbnail=case id
when 'gyutan-no-lemon' then '/library-images/overseas-gyutan-no-lemon.jpg'
when 'review-1783502664233' then '/library-images/overseas-review-1783502664233.jpg'
when 'review-1783518105600' then '/library-images/overseas-review-1783518105600.jpg'
when 'review-1783518419311' then '/library-images/overseas-review-1783518419311.png'
when 'review-1783836233606' then '/library-images/overseas-review-1783836233606.jpg'
else null end
where scope='overseas' and id in ('chinpunkanpun','gyutan-no-lemon','mei','review-1783502664233','review-1783518105600','review-1783518287798','review-1783518419311','review-1783518692981','review-1783836233606')
  and thumbnail ~ '^https://(places[.]googleapis[.]com|maps[.]googleapis[.]com|[^/]*[.]googleusercontent[.]com|[^/]*[.]ggpht[.]com)/';
commit;

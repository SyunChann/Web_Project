begin;
-- Fill only empty thumbnails of the 23 library records added on 2026-12-11.
-- Original user-authored content and photos are not changed.
update public.reviews set thumbnail='/library-images/demo-20261211-misaeng.jpg',thumbnail_alt='응답하라 1988 대표 이미지' where id='demo-20261211-misaeng' and author_id is null and (thumbnail is null or thumbnail='');
update public.reviews set thumbnail='/library-images/demo-20261211-hospital.jpg',thumbnail_alt='슬기로운 의사생활 대표 이미지' where id='demo-20261211-hospital' and author_id is null and (thumbnail is null or thumbnail='');
update public.watchlist_items set thumbnail='/library-images/demo-20261211-misaeng.jpg',thumbnail_alt='응답하라 1988 대표 이미지' where id='demo-20261211-watch-reply' and author_id is null and (thumbnail is null or thumbnail='');
update public.watchlist_items set thumbnail='/library-images/demo-20261211-watch-signal.jpg',thumbnail_alt='시그널 대표 이미지' where id='demo-20261211-watch-signal' and author_id is null and (thumbnail is null or thumbnail='');
update public.merchandise_reviews set thumbnail='/library-images/demo-20261211-keyboard.jpg',thumbnail_alt='키크론 K2 무선 기계식 키보드 V2 대표 이미지' where id='demo-20261211-keyboard' and author_id is null and (thumbnail is null or thumbnail='');
update public.merchandise_reviews set thumbnail='/library-images/demo-20261211-bag.jpg',thumbnail_alt='이케아 FRAKTA 쇼핑백 대표 이미지' where id='demo-20261211-bag' and author_id is null and (thumbnail is null or thumbnail='');
update public.merchandise_reviews set thumbnail='/library-images/demo-20261211-cream.jpg',thumbnail_alt='세라비 모이스처라이징 크림 대표 이미지' where id='demo-20261211-cream' and author_id is null and (thumbnail is null or thumbnail='');
update public.merchandise_reviews set thumbnail='/library-images/demo-20261211-supplement.jpg',thumbnail_alt='센트룸 어덜트 멀티비타민 대표 이미지' where id='demo-20261211-supplement' and author_id is null and (thumbnail is null or thumbnail='');
update public.merchandise_reviews set thumbnail='/library-images/demo-20261211-tumbler.jpg',thumbnail_alt='클린켄틴 클래식 18oz 워터보틀 대표 이미지' where id='demo-20261211-tumbler' and author_id is null and (thumbnail is null or thumbnail='');
update public.merchandise_reviews set thumbnail='/library-images/demo-20261211-lamp.jpg',thumbnail_alt='이케아 TERTIAL 작업등 대표 이미지' where id='demo-20261211-lamp' and author_id is null and (thumbnail is null or thumbnail='');
update public.merchandise_reviews set thumbnail='/library-images/demo-20261211-mat.jpg',thumbnail_alt='만두카 PRO 요가 매트 6mm 대표 이미지' where id='demo-20261211-mat' and author_id is null and (thumbnail is null or thumbnail='');
update public.merchandise_reviews set thumbnail='/library-images/demo-20261211-pouch.png',thumbnail_alt='앤커 나노 충전기 30W 대표 이미지' where id='demo-20261211-pouch' and author_id is null and (thumbnail is null or thumbnail='');
update public.restaurant_reviews set thumbnail='/library-images/demo-20261211-rice.png',thumbnail_alt='본죽 대표 이미지' where id='demo-20261211-rice' and author_id is null and (thumbnail is null or thumbnail='');
update public.restaurant_reviews set thumbnail='/library-images/demo-20261211-soup.jpg',thumbnail_alt='하동관 대표 이미지' where id='demo-20261211-soup' and author_id is null and (thumbnail is null or thumbnail='');
update public.restaurant_reviews set thumbnail='/library-images/demo-20261211-coffee.png',thumbnail_alt='카페 어니언 대표 이미지' where id='demo-20261211-coffee' and author_id is null and (thumbnail is null or thumbnail='');
update public.restaurant_reviews set thumbnail='/library-images/demo-20261211-dessert.webp',thumbnail_alt='테라로사 대표 이미지' where id='demo-20261211-dessert' and author_id is null and (thumbnail is null or thumbnail='');
update public.restaurant_reviews set thumbnail='/library-images/demo-20261211-noodle.png',thumbnail_alt='포메인 대표 이미지' where id='demo-20261211-noodle' and author_id is null and (thumbnail is null or thumbnail='');
update public.restaurant_reviews set thumbnail='/library-images/demo-20261211-market.png',thumbnail_alt='이삭토스트 대표 이미지' where id='demo-20261211-market' and author_id is null and (thumbnail is null or thumbnail='');
update public.travel set thumbnail='/library-images/demo-20261211-trip-tokyo.webp',thumbnail_alt='라포레 하라주쿠 대표 이미지' where id='demo-20261211-trip-tokyo' and author_id is null and (thumbnail is null or thumbnail='');
update public.travel set thumbnail='/library-images/demo-20261211-trip-osaka.jpg',thumbnail_alt='오사카성 천수각 대표 이미지' where id='demo-20261211-trip-osaka' and author_id is null and (thumbnail is null or thumbnail='');
update public.travel set thumbnail='/library-images/demo-20261211-trip-kyoto.jpg',thumbnail_alt='기요미즈데라 대표 이미지' where id='demo-20261211-trip-kyoto' and author_id is null and (thumbnail is null or thumbnail='');
update public.travel set thumbnail='/library-images/demo-20261211-trip-sapporo.jpg',thumbnail_alt='삿포로 오도리 공원 대표 이미지' where id='demo-20261211-trip-sapporo' and author_id is null and (thumbnail is null or thumbnail='');
update public.travel set thumbnail='/library-images/demo-20261211-trip-naha.jpg',thumbnail_alt='나미노우에구 대표 이미지' where id='demo-20261211-trip-naha' and author_id is null and (thumbnail is null or thumbnail='');
commit;

begin;
-- Replaces only the 35 content records added in batch 20261211.
-- No account, grant, schema or existing user-authored content changes.
-- rating=0 is an unscored storage value for the reference IDs; the UI displays information instead of a personal score.
update public.reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='하데스',type='game',genre=array['로그라이크','액션']::text[],rating=0,watched_at='2026-12-11',thumbnail='https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/header.jpg?t=1758127023',thumbnail_alt='하데스 공식 이미지',summary='Supergiant Games가 개발한 로그라이크 액션 게임. 자그레우스가 지하세계를 탈출하는 여정을 다룬다.',review='개발사: Supergiant Games. Steam 공개일: 2020년 9월 17일.

그리스 신화를 바탕으로 던전을 반복 탐험하고, 무기와 신들의 능력을 조합하는 구조다. Bastion·Transistor·Pyre를 만든 개발사의 작품이다.

판매 가격과 할인 여부, 지원 언어와 시스템 요구 사항은 아래 Steam 공식 상점에서 확인할 수 있다.

출처: https://store.steampowered.com/api/appdetails?appids=1145360&l=koreana
자료 확인: 2026-12-11' where id='demo-20261211-hades' and author_id is null;
update public.reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='스타듀 밸리',type='game',genre=array['농장 시뮬레이션','생활']::text[],rating=0,watched_at='2026-12-11',thumbnail='https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/413150/header.jpg?t=1786554168',thumbnail_alt='스타듀 밸리 공식 이미지',summary='ConcernedApe가 개발한 농장 생활 시뮬레이션. 물려받은 농장을 일구고 마을에서 생활하는 게임이다.',review='개발사: ConcernedApe. Steam 공개일: 2016년 2월 26일.

농장 경영을 중심으로 낚시와 채집, 광산 탐험, 마을 주민과의 교류 등 여러 활동을 선택할 수 있다.

구매 조건과 지원 환경은 Steam 공식 상점에 표시된 정보를 기준으로 확인하면 된다.

출처: https://store.steampowered.com/api/appdetails?appids=413150&l=koreana
자료 확인: 2026-12-11' where id='demo-20261211-stardew' and author_id is null;
update public.reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='응답하라 1988',type='drama',genre=array['가족','휴먼']::text[],rating=0,watched_at='2026-12-11',thumbnail='',thumbnail_alt='응답하라 1988 공식 이미지',summary='1988년 서울 쌍문동을 배경으로, 다섯 친구와 이웃 가족들의 관계를 그린 tvN 드라마.',review='작품명: 응답하라 1988 / Reply 1988. 제작·유통 정보는 CJ ENM의 공식 작품 소개에서 확인할 수 있다.

한 동네에서 자란 친구들의 우정과 가족의 일상을 함께 다룬다. 특정 인물 한 명의 성장만이 아니라 이웃 사이의 관계가 주요 축을 이룬다.

관련 사진과 작품 안내는 CJ ENM 공식 페이지에서 제공한다.

출처: https://www.cjenm.com/en/featured-contents/reply-1988/
자료 확인: 2026-12-11' where id='demo-20261211-misaeng' and author_id is null;
update public.reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='슬기로운 의사생활',type='drama',genre=array['휴먼','일상']::text[],rating=0,watched_at='2026-12-11',thumbnail='',thumbnail_alt='슬기로운 의사생활 공식 이미지',summary='병원에서 일하는 의대 동기 다섯 명을 중심으로, 의료진과 환자들의 일상을 다룬 tvN 드라마.',review='공식 영문 작품명: Hospital Playlist. CJ ENM이 공식 작품 소개와 인물·사진 자료를 제공한다.

의료 현장의 사건과 친구들의 관계, 각자의 일상을 병행해서 보여주는 작품이다.

작품 소개와 공식 자료는 아래 CJ ENM 페이지에서 확인할 수 있다.

출처: https://www.cjenm.com/en/featured-contents/hospital-playlist/
자료 확인: 2026-12-11' where id='demo-20261211-hospital' and author_id is null;
update public.watchlist_items set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='할로우 나이트',type='game',genre=array['액션','탐험']::text[],status='waiting',release_label='2017.02.24 Steam 출시',release_precision='day',thumbnail='https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/3c3489495136b26b34f8a9543c7f5645b99d388c/header.jpg?t=1776125684',thumbnail_alt='할로우 나이트 공식 이미지',reason='Team Cherry가 개발한 2D 액션 어드벤처. 곤충 왕국의 동굴과 도시를 탐험하며 새로운 능력으로 이동 범위를 넓힌다.

공식 소개와 구매·시청 정보를 모아둔 작품 목록이다.

출처: https://store.steampowered.com/api/appdetails?appids=367520&l=koreana
자료 확인: 2026-12-11',release_year=2017,release_month=2,release_day=24 where id='demo-20261211-watch-hollow' and author_id is null;
update public.watchlist_items set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='셀레스트',type='game',genre=array['플랫포머','인디']::text[],status='waiting',release_label='2018.01.25 Steam 출시',release_precision='day',thumbnail='https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/504230/header.jpg?t=1714089525',thumbnail_alt='셀레스트 공식 이미지',reason='매들린의 셀레스트 산 등반을 다룬 정밀 조작 플랫포머. 수작업으로 구성한 스테이지와 숨겨진 도전 과제가 중심이다.

공식 소개와 구매·시청 정보를 모아둔 작품 목록이다.

출처: https://store.steampowered.com/api/appdetails?appids=504230&l=koreana
자료 확인: 2026-12-11',release_year=2018,release_month=1,release_day=25 where id='demo-20261211-watch-celeste' and author_id is null;
update public.watchlist_items set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='응답하라 1988',type='drama',genre=array['가족','휴먼']::text[],status='waiting',release_label='공개된 작품',release_precision='tba',thumbnail='',thumbnail_alt='응답하라 1988 공식 이미지',reason='1988년 서울의 동네와 가족, 함께 자란 친구들의 관계를 담은 드라마. CJ ENM의 공식 작품 자료로 정보를 확인할 수 있다.

공식 소개와 구매·시청 정보를 모아둔 작품 목록이다.

출처: https://www.cjenm.com/en/featured-contents/reply-1988/
자료 확인: 2026-12-11',release_year=null,release_month=null,release_day=null where id='demo-20261211-watch-reply' and author_id is null;
update public.watchlist_items set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='시그널',type='drama',genre=array['범죄','스릴러']::text[],status='waiting',release_label='공개된 작품',release_precision='tba',thumbnail='',thumbnail_alt='시그널 공식 이미지',reason='과거와 현재의 형사들이 무전을 통해 사건을 추적하는 범죄 수사 드라마. 공식 영문 작품명은 Signal이다.

공식 소개와 구매·시청 정보를 모아둔 작품 목록이다.

출처: https://www.cjenm.com/en/featured-contents/signal/
자료 확인: 2026-12-11',release_year=null,release_month=null,release_day=null where id='demo-20261211-watch-signal' and author_id is null;
update public.merchandise_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='키크론 K2 무선 기계식 키보드 V2',category='electronics',tags=array['키보드','무선','데스크']::text[],rating=0,purchased_at='2026-12-11T05:00:00Z',thumbnail='',thumbnail_alt='키크론 K2 무선 기계식 키보드 V2 제조사 공식 이미지',summary='75% 배열과 유선·무선 연결을 지원하는 키크론의 기계식 키보드.',review='공식 제품명: Keychron K2 Wireless Mechanical Keyboard (Version 2).

제조사는 75% 배열, 최대 3대 기기 연결, 유선 연결 선택과 Mac 환경용 배열을 안내한다. 스위치·백라이트 등은 선택 옵션에 따라 구성이 달라진다.

제품 옵션과 배송 지역, 현재 가격은 제조사 공식 판매 페이지에서 확인할 수 있다.

출처: https://www.keychron.com/products/keychron-k2-wireless-mechanical-keyboard
자료 확인: 2026-12-11',product_name='키크론 K2 무선 기계식 키보드 V2',purchase_url='https://www.keychron.com/products/keychron-k2-wireless-mechanical-keyboard',product_id=null,current_lowest_price=null where id='demo-20261211-keyboard' and author_id is null;
update public.merchandise_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='이케아 FRAKTA 쇼핑백',category='fashion',tags=array['가방','수납']::text[],rating=0,purchased_at='2026-12-11T05:00:00Z',thumbnail='',thumbnail_alt='FRAKTA 쇼핑백 제조사 공식 이미지',summary='이케아의 재사용 쇼핑백 FRAKTA.',review='FRAKTA는 이케아의 쇼핑백 제품명이다. 물건을 담아 옮기거나 일상 수납에 활용하는 가방으로 알려져 있다.

현재 판매 제품과 옵션은 이케아 공식 카탈로그에서 확인할 수 있다.

제조사 공식 카탈로그: https://www.ikea.com/us/en/cat/products-products/
자료 확인: 2026-12-11',product_name='이케아 FRAKTA 쇼핑백',purchase_url='https://www.ikea.com/us/en/cat/products-products/',product_id=null,current_lowest_price=null where id='demo-20261211-bag' and author_id is null;
update public.merchandise_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='세라비 모이스처라이징 크림',category='cosmetics',tags=array['보습','스킨케어']::text[],rating=0,purchased_at='2026-12-11T05:00:00Z',thumbnail='',thumbnail_alt='세라비 모이스처라이징 크림 제조사 공식 이미지',summary='세라비가 얼굴과 몸의 보습을 위해 판매하는 크림.',review='공식 제품명: CeraVe Moisturizing Cream.

공식 안내에서는 세라마이드를 함유한 얼굴·바디용 보습 크림으로 소개한다. 성분표와 제품별 사용 안내는 제조사 페이지에서 확인할 수 있다.

개인의 피부 상태에 따른 사용 판단과 실제 사용감은 제품 정보와 구분해서 살펴보는 것이 좋다.

출처: https://www.cerave.com/skincare/moisturizers/moisturizing-cream
자료 확인: 2026-12-11',product_name='세라비 모이스처라이징 크림',purchase_url='https://www.cerave.com/skincare/moisturizers/moisturizing-cream',product_id=null,current_lowest_price=null where id='demo-20261211-cream' and author_id is null;
update public.merchandise_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='센트룸 어덜트 멀티비타민',category='supplements',tags=array['멀티비타민','성분표']::text[],rating=0,purchased_at='2026-12-11T05:00:00Z',thumbnail='',thumbnail_alt='센트룸 어덜트 멀티비타민 제조사 공식 이미지',summary='성인을 대상으로 판매하는 센트룸의 멀티비타민 제품.',review='공식 제품명: Centrum Adults.

국가별 판매 제품의 성분·함량·섭취 안내가 다를 수 있어, 구매할 제품의 라벨과 제조사 안내를 함께 확인해야 한다.

아래 링크는 미국 공식 제품 소개다. 성분과 섭취 안내는 실제 구매 제품의 라벨을 기준으로 확인할 수 있다.

출처: https://www.centrum.com/products/multivitamins/centrum-adults/
자료 확인: 2026-12-11',product_name='센트룸 어덜트 멀티비타민',purchase_url='https://www.centrum.com/products/multivitamins/centrum-adults/',product_id=null,current_lowest_price=null where id='demo-20261211-supplement' and author_id is null;
update public.merchandise_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='클린켄틴 클래식 18oz 워터보틀',category='lifestyle',tags=array['물병','스테인리스']::text[],rating=0,purchased_at='2026-12-11T05:00:00Z',thumbnail='',thumbnail_alt='클린켄틴 클래식 18oz 워터보틀 제조사 공식 이미지',summary='18oz 용량과 스포츠 캡을 갖춘 클린켄틴의 클래식 물병.',review='공식 안내는 18/8 스테인리스 소재와 스테인리스 빨대를 갖춘 Flip Seal Sport Cap을 소개한다.

좁은 형태의 클래식 보틀로 휴대와 수납을 고려한 제품이다. 색상과 캡 구성, 용량은 구매 옵션을 기준으로 확인할 수 있다.

캡 구성과 용량은 제조사에 표시된 선택 옵션을 기준으로 확인할 수 있다.

출처: https://www.kleankanteen.com/products/water-bottle-classic-18-oz
자료 확인: 2026-12-11',product_name='클린켄틴 클래식 18oz 워터보틀',purchase_url='https://www.kleankanteen.com/products/water-bottle-classic-18-oz',product_id=null,current_lowest_price=null where id='demo-20261211-tumbler' and author_id is null;
update public.merchandise_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='이케아 TERTIAL 작업등',category='lifestyle',tags=array['조명','데스크']::text[],rating=0,purchased_at='2026-12-11T05:00:00Z',thumbnail='',thumbnail_alt='이케아 TERTIAL 작업등 제조사 공식 이미지',summary='암과 헤드의 각도를 조절할 수 있는 이케아의 작업용 조명.',review='공식 제품명: TERTIAL work lamp, dark gray. 제품 번호: 20355434.

제조사는 스틸 구조와 각도 조절이 가능한 암·헤드, 책상 설치 또는 벽 설치 방식을 안내한다.

전원 규격과 포함 구성품은 국가별 판매 페이지를 기준으로 확인해야 한다. 아래는 미국 공식 제품 페이지다.

출처: https://www.ikea.com/us/en/p/tertial-work-lamp-dark-gray-20355434/
자료 확인: 2026-12-11',product_name='이케아 TERTIAL 작업등',purchase_url='https://www.ikea.com/us/en/p/tertial-work-lamp-dark-gray-20355434/',product_id=null,current_lowest_price=null where id='demo-20261211-lamp' and author_id is null;
update public.merchandise_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='만두카 PRO 요가 매트 6mm',category='sports',tags=array['요가','운동','매트']::text[],rating=0,purchased_at='2026-12-11T05:00:00Z',thumbnail='',thumbnail_alt='만두카 PRO 요가 매트 6mm 제조사 공식 이미지',summary='만두카가 판매하는 6mm 두께의 PRO 시리즈 요가 매트.',review='공식 제품명: PRO Yoga Mat 6mm.

공식 페이지는 고밀도 매트와 6mm 두께, 제품 보증에 관한 정보를 제공한다. 길이·색상·무게와 보증 조건은 선택 제품과 판매 지역을 확인해야 한다.

길이·색상과 보관·관리 방법은 제조사 공식 제품 안내에서 확인할 수 있다.

출처: https://www.manduka.com/products/manduka-pro-yoga-mat
자료 확인: 2026-12-11',product_name='만두카 PRO 요가 매트 6mm',purchase_url='https://www.manduka.com/products/manduka-pro-yoga-mat',product_id=null,current_lowest_price=null where id='demo-20261211-mat' and author_id is null;
update public.merchandise_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='앤커 나노 충전기 30W',category='other',tags=array['충전기','여행','USB-C']::text[],rating=0,purchased_at='2026-12-11T05:00:00Z',thumbnail='',thumbnail_alt='앤커 나노 충전기 30W 제조사 공식 이미지',summary='GaN 기술을 적용한 앤커의 소형 30W 충전기.',review='공식 제품명: Anker Nano Charger (30W). 모델: A2147.

공식 제품 안내는 GaN 기반 소형 설계와 30W 출력을 소개한다. 충전 속도는 연결 기기와 케이블, 지원 충전 규격에 따라 달라진다.

플러그 규격과 포함 구성품은 판매 지역별로 확인해야 한다. 아래는 미국 공식 제품 페이지다.

출처: https://www.anker.com/products/a2147
자료 확인: 2026-12-11',product_name='앤커 나노 충전기 30W',purchase_url='https://www.anker.com/products/a2147',product_id=null,current_lowest_price=null where id='demo-20261211-pouch' and author_id is null;
update public.restaurant_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='본죽',store_name='본죽',scope='domestic',category='korean',companion='other',rating=0,visited_at='2026-12-11',thumbnail='',thumbnail_alt='본죽 공식 브랜드 이미지',summary='죽 메뉴를 중심으로 운영하는 본아이에프의 외식 브랜드.',review='본아이에프 공식 홈페이지에서 본죽의 브랜드 소개, 메뉴, 매장 찾기를 제공한다.

매장별 위치와 영업 여부는 공식 매장 찾기에서 확인할 수 있다. 메뉴 가격과 제공 메뉴는 이용할 지점의 안내를 확인하는 편이 정확하다.

출처: https://www.bonif.co.kr/
자료 확인: 2026-12-11',will_revisit=false,has_parking=null,address=null,latitude=null,longitude=null,place_id=null,map_url='https://www.google.com/maps/search/?api=1&query=%EB%B3%B8%EC%A3%BD' where id='demo-20261211-rice' and author_id is null;
update public.restaurant_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='하동관',store_name='하동관',scope='domestic',category='korean',companion='other',rating=0,visited_at='2026-12-11',thumbnail='',thumbnail_alt='하동관 공식 브랜드 이미지',summary='곰탕을 중심으로 소개하는 서울의 음식점.',review='공식 홈페이지는 하동관의 역사와 곰탕, 찾아오는 길을 안내한다.

곰탕과 관련한 제품·매장 정보는 공식 메뉴와 지점 안내를 기준으로 확인할 수 있다. 개별 지점의 영업 정보는 방문 전에 확인하는 것이 좋다.

출처: https://www.hadongkwan.com/
자료 확인: 2026-12-11',will_revisit=false,has_parking=null,address=null,latitude=null,longitude=null,place_id=null,map_url='https://www.google.com/maps/search/?api=1&query=%ED%95%98%EB%8F%99%EA%B4%80' where id='demo-20261211-soup' and author_id is null;
update public.restaurant_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='카페 어니언',store_name='카페 어니언',scope='domestic',category='cafe',companion='other',rating=0,visited_at='2026-12-11',thumbnail='',thumbnail_alt='카페 어니언 공식 브랜드 이미지',summary='커피와 베이커리를 함께 선보이는 카페 브랜드.',review='공식 명칭: Cafe Onion / 카페 어니언.

공식 홈페이지는 브랜드 소개와 커피, 소식과 연락처를 제공한다. 방문할 매장은 공식 안내에서 구분해 확인할 수 있다.

출처: https://onionkr.com/
자료 확인: 2026-12-11',will_revisit=false,has_parking=null,address=null,latitude=null,longitude=null,place_id=null,map_url='https://www.google.com/maps/search/?api=1&query=%EC%B9%B4%ED%8E%98%20%EC%96%B4%EB%8B%88%EC%96%B8' where id='demo-20261211-coffee' and author_id is null;
update public.restaurant_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='테라로사',store_name='테라로사',scope='domestic',category='cafe',companion='other',rating=0,visited_at='2026-12-11',thumbnail='',thumbnail_alt='테라로사 공식 브랜드 이미지',summary='스페셜티 커피를 중심으로 원두와 카페 관련 정보를 제공하는 브랜드.',review='공식 홈페이지는 ''Since 2002''와 스페셜티 커피를 브랜드 소개로 안내한다.

원두와 푸드, 초콜릿 등 판매 정보와 브랜드 소식을 제공한다. 매장과 온라인 판매 제품의 구성을 구분해 확인할 수 있다.

출처: https://terarosa.com/
자료 확인: 2026-12-11',will_revisit=false,has_parking=null,address=null,latitude=null,longitude=null,place_id=null,map_url='https://www.google.com/maps/search/?api=1&query=%ED%85%8C%EB%9D%BC%EB%A1%9C%EC%82%AC' where id='demo-20261211-dessert' and author_id is null;
update public.restaurant_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='포메인',store_name='포메인',scope='domestic',category='asian',companion='other',rating=0,visited_at='2026-12-11',thumbnail='',thumbnail_alt='포메인 공식 브랜드 이미지',summary='베트남 쌀국수와 관련 메뉴를 제공하는 국내 외식 브랜드.',review='공식 브랜드명: 포메인 / Phomein.

메뉴와 매장 정보는 브랜드 공식 홈페이지에서 확인할 수 있다. 개별 지점의 운영 여부와 가격은 지점 안내를 확인해야 한다.

출처: https://www.phomein.com/
자료 확인: 2026-12-11',will_revisit=false,has_parking=null,address=null,latitude=null,longitude=null,place_id=null,map_url='https://www.google.com/maps/search/?api=1&query=%ED%8F%AC%EB%A9%94%EC%9D%B8' where id='demo-20261211-noodle' and author_id is null;
update public.restaurant_reviews set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),title='이삭토스트',store_name='이삭토스트',scope='domestic',category='other',companion='other',rating=0,visited_at='2026-12-11',thumbnail='',thumbnail_alt='이삭토스트 공식 브랜드 이미지',summary='토스트를 중심으로 음료와 사이드 메뉴를 제공하는 국내 외식 브랜드.',review='공식 홈페이지는 토스트·음료·사이드 메뉴, 브랜드 소개와 매장 찾기를 제공한다.

토스트 메뉴와 매장 정보는 아래 공식 페이지에서 확인할 수 있다. 지점별 운영시간과 현재 판매 메뉴는 방문할 매장의 안내를 확인하면 된다.

출처: https://www.isaac-toast.co.kr/
자료 확인: 2026-12-11',will_revisit=false,has_parking=null,address=null,latitude=null,longitude=null,place_id=null,map_url='https://www.google.com/maps/search/?api=1&query=%EC%9D%B4%EC%82%AD%ED%86%A0%EC%8A%A4%ED%8A%B8' where id='demo-20261211-market' and author_id is null;
update public.travel set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),scope='overseas',trip_title='라포레 하라주쿠',title='라포레 하라주쿠',store_name='라포레 하라주쿠',category='japan',city='일본 도쿄',latitude=null,longitude=null,map_url='https://www.google.com/maps/search/?api=1&query=%EB%9D%BC%ED%8F%AC%EB%A0%88%20%ED%95%98%EB%9D%BC%EC%A3%BC%EC%BF%A0%20%EC%9D%BC%EB%B3%B8%20%EB%8F%84%EC%BF%84',rating=0,visited_at='2026-12-11',visited_time=null,thumbnail='',thumbnail_alt='라포레 하라주쿠 공식 소개 이미지',summary='하라주쿠의 패션·문화 공간으로 도쿄 공식 관광 가이드에 소개된 상업 시설.',review='GO TOKYO는 라포레 하라주쿠를 도쿄의 관광·쇼핑 장소로 소개한다.

하라주쿠·오모테산도 일대에서 방문할 쇼핑 공간을 찾을 때 참고할 수 있다. 입점 매장과 행사, 운영시간은 시설 공식 안내를 함께 확인하면 된다.

출처: https://www.gotokyo.org/en/spot/35/index.html
자료 확인: 2026-12-11',itinerary='[]'::jsonb,address=null,place_id=null where id='demo-20261211-trip-tokyo' and author_id is null;
update public.travel set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),scope='overseas',trip_title='오사카성 천수각',title='오사카성 천수각',store_name='오사카성 천수각',category='japan',city='일본 오사카',latitude=34.687315,longitude=135.526201,map_url='https://www.google.com/maps/search/?api=1&query=%EC%98%A4%EC%82%AC%EC%B9%B4%EC%84%B1%20%EC%B2%9C%EC%88%98%EA%B0%81%20%EC%9D%BC%EB%B3%B8%20%EC%98%A4%EC%82%AC%EC%B9%B4',rating=0,visited_at='2026-12-11',visited_time=null,thumbnail='',thumbnail_alt='오사카성 천수각 공식 소개 이미지',summary='오사카성의 역사와 관련 자료를 전시하는 천수각 박물관.',review='현재의 천수각은 1931년에 시민들의 기부로 재건된 건물로 공식 홈페이지가 소개한다.

도요토미 시대와 도쿠가와 시대, 성곽의 역사와 전시에 관한 정보를 제공한다.

관람 시간과 입장권, 특별 전시는 오사카성 천수각 공식 홈페이지에서 확인할 수 있다.

출처: https://www.osakacastle.net/
자료 확인: 2026-12-11',itinerary='[]'::jsonb,address=null,place_id=null where id='demo-20261211-trip-osaka' and author_id is null;
update public.travel set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),scope='overseas',trip_title='기요미즈데라',title='기요미즈데라',store_name='기요미즈데라',category='japan',city='일본 교토',latitude=34.994856,longitude=135.785046,map_url='https://www.google.com/maps/search/?api=1&query=%EA%B8%B0%EC%9A%94%EB%AF%B8%EC%A6%88%EB%8D%B0%EB%9D%BC%20%EC%9D%BC%EB%B3%B8%20%EA%B5%90%ED%86%A0',rating=0,visited_at='2026-12-11',visited_time=null,thumbnail='',thumbnail_alt='기요미즈데라 공식 소개 이미지',summary='교토에 위치한 사찰로, 공식 홈페이지에서 1,200년이 넘는 역사와 세계유산 정보를 소개한다.',review='공식 영문 명칭: Kiyomizu-dera Temple.

사찰 소개와 참배, 위치, 특별 관람 안내를 공식 홈페이지에서 제공한다. 계절별 야간 특별 관람 등은 날짜와 운영 조건을 별도로 확인할 수 있다.

출처: https://www.kiyomizudera.or.jp/en/
자료 확인: 2026-12-11',itinerary='[]'::jsonb,address=null,place_id=null where id='demo-20261211-trip-kyoto' and author_id is null;
update public.travel set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),scope='overseas',trip_title='삿포로 오도리 공원',title='삿포로 오도리 공원',store_name='삿포로 오도리 공원',category='japan',city='일본 삿포로',latitude=43.059732,longitude=141.347343,map_url='https://www.google.com/maps/search/?api=1&query=%EC%82%BF%ED%8F%AC%EB%A1%9C%20%EC%98%A4%EB%8F%84%EB%A6%AC%20%EA%B3%B5%EC%9B%90%20%EC%9D%BC%EB%B3%B8%20%EC%82%BF%ED%8F%AC%EB%A1%9C',rating=0,visited_at='2026-12-11',visited_time=null,thumbnail='',thumbnail_alt='삿포로 오도리 공원 공식 소개 이미지',summary='삿포로 도심에서 동서 약 1.5km로 이어지는 공원.',review='공원 공식 안내에 따르면 역사는 1871년부터 시작된다.

도심 산책과 계절별 행사 정보를 확인할 수 있으며, 공원 구역과 접근 방법은 공식 공원 안내가 제공한다.

출처: https://odori-park.jp/en/
자료 확인: 2026-12-11',itinerary='[]'::jsonb,address=null,place_id=null where id='demo-20261211-trip-sapporo' and author_id is null;
update public.travel set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),scope='overseas',trip_title='나미노우에구',title='나미노우에구',store_name='나미노우에구',category='japan',city='일본 오키나와 나하',latitude=26.220705,longitude=127.670271,map_url='https://www.google.com/maps/search/?api=1&query=%EB%82%98%EB%AF%B8%EB%85%B8%EC%9A%B0%EC%97%90%EA%B5%AC%20%EC%9D%BC%EB%B3%B8%20%EC%98%A4%ED%82%A4%EB%82%98%EC%99%80%20%EB%82%98%ED%95%98',rating=0,visited_at='2026-12-11',visited_time=null,thumbnail='',thumbnail_alt='나미노우에구 공식 소개 이미지',summary='나하에 위치한 신사로, 공식 홈페이지에서 유래와 행사, 위치를 안내한다.',review='공식 일본어 명칭: 波上宮.

신사의 유래와 연중 행사, 지도·연락처 등을 홈페이지에서 확인할 수 있다. 행사 참여와 참배 관련 조건은 공식 최신 공지를 확인하면 된다.

출처: https://naminouegu.jp/
자료 확인: 2026-12-11',itinerary='[]'::jsonb,address=null,place_id=null where id='demo-20261211-trip-naha' and author_id is null;
update public.drink_posts set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),name='메이커스 마크',category='whisky',kind='curious',rating=null,methods='{}'::text[],tags='{}'::text[],images='{}'::text[],body='켄터키 스트레이트 버번 위스키로, 제조사는 부드러운 붉은 겨울밀을 사용한다고 소개한다.

공식 제품명: Maker''s Mark Kentucky Straight Bourbon.

제품의 제조 배경과 라인업은 제조사 공식 페이지에서 확인할 수 있다.

출처: https://www.makersmark.com/bourbons/makers-mark
자료 확인: 2026-12-11' where id='d2026121-1000-4000-8000-000000000001' and author_id is null;
update public.drink_posts set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),name='닷사이',category='sake',kind='curious',rating=null,methods='{}'::text[],tags='{}'::text[],images='{}'::text[],body='일본의 사케 브랜드로, 공식 홈페이지에서 양조 철학과 제품을 소개한다.

공식 영문 명칭: Dassai. 운영 회사: DASSAI Inc.

제품 라인업과 판매점, 견학 안내를 공식 홈페이지에서 제공한다. 제품별 정미율과 구성은 개별 제품 안내를 확인하면 된다.

출처: https://dassai.com/en/
자료 확인: 2026-12-11' where id='d2026121-1000-4000-8000-000000000002' and author_id is null;
update public.drink_posts set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),name='국순당 생막걸리',category='traditional',kind='curious',rating=null,methods='{}'::text[],tags='{}'::text[],images='{}'::text[],body='국순당이 공식 홈페이지에서 소개하는 막걸리 제품.

국순당 공식 홈페이지는 생막걸리와 막걸리 제품군, 백세주 등 브랜드 정보를 제공한다.

제품별 용량과 원재료, 보관 조건은 해당 제품의 공식 정보와 실제 라벨을 함께 확인할 수 있다.

출처: https://www.ksdb.co.kr/
자료 확인: 2026-12-11' where id='d2026121-1000-4000-8000-000000000003' and author_id is null;
update public.drink_posts set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),name='아사히 슈퍼드라이',category='beer',kind='curious',rating=null,methods='{}'::text[],tags='{}'::text[],images='{}'::text[],body='아사히맥주가 판매하는 Super Dry 맥주 제품.

공식 제품명: アサヒスーパードライ / Asahi Super Dry.

일본 공식 제품 페이지에서 제품과 패키지 정보를 확인할 수 있다. 국가별 판매 제품과 용량 구성은 달라질 수 있다.

출처: https://www.asahibeer.co.jp/products/beer/superdry/superdry.html
자료 확인: 2026-12-11' where id='d2026121-1000-4000-8000-000000000004' and author_id is null;
update public.drink_posts set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),name='기네스 드래프트',category='beer',kind='curious',rating=null,methods='{}'::text[],tags='{}'::text[],images='{}'::text[],body='기네스가 공식 홈페이지에서 소개하는 아일랜드 스타우트.

공식 제품명: Guinness Draught.

기네스는 드래프트 제품의 특징과 제공 방식을 공식 페이지에서 소개한다. 판매 지역과 용기별 제품 정보는 구분해서 확인할 수 있다.

출처: https://www.guinness.com/en/beers/guinness-draught
자료 확인: 2026-12-11' where id='d2026121-1000-4000-8000-000000000005' and author_id is null;
update public.drink_posts set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),name='화요',category='traditional',kind='curious',rating=null,methods='{}'::text[],tags='{}'::text[],images='{}'::text[],body='국산 쌀을 바탕으로 제조하는 한국의 증류주 브랜드.

공식 홈페이지에서 브랜드 이야기와 제조 과정, 제품 라인업을 소개한다.

제품별 도수와 용량은 라벨과 개별 제품 안내를 기준으로 확인하면 된다.

출처: https://hwayo.com/
자료 확인: 2026-12-11' where id='d2026121-1000-4000-8000-000000000006' and author_id is null;
update public.drink_posts set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),name='봄베이 사파이어',category='other',kind='curious',rating=null,methods='{}'::text[],tags='{}'::text[],images='{}'::text[],body='공식 홈페이지에서 프리미엄 런던 드라이 진으로 소개하는 브랜드.

공식 영문 명칭: Bombay Sapphire.

제품 라인업과 진을 활용한 칵테일 레시피를 제조사 공식 페이지에서 제공한다.

출처: https://www.bombaysapphire.com/
자료 확인: 2026-12-11' where id='d2026121-1000-4000-8000-000000000007' and author_id is null;
update public.drink_posts set author_id=null,author_name='취향보관소',created_at=now(),updated_at=now(),name='The CHOYA 숙성 1년',category='other',kind='curious',rating=null,methods='{}'::text[],tags='{}'::text[],images='{}'::text[],body='일본 CHOYA의 매실주 제품군에 포함된 숙성 1년 제품.

일본 공식 제품 목록에 ''The CHOYA 熟成一年''로 소개되어 있다.

CHOYA 공식 페이지는 매실주와 다른 주류, 무알코올·음료 제품을 구분해 안내한다. 구매 시 제품 종류와 도수 표기를 함께 확인할 수 있다.

출처: https://www.choya.co.jp/products/
자료 확인: 2026-12-11' where id='d2026121-1000-4000-8000-000000000008' and author_id is null;

-- Packaged representative images; official source provenance is in data/library-image-sources.json.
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

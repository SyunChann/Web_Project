# 취향 보관소

[![Build Check](https://github.com/SyunChann/Web_Project/actions/workflows/build-check.yml/badge.svg)](https://github.com/SyunChann/Web_Project/actions/workflows/build-check.yml)
[![Discovery API Check](https://github.com/SyunChann/Web_Project/actions/workflows/discovery-api-check.yml/badge.svg)](https://github.com/SyunChann/Web_Project/actions/workflows/discovery-api-check.yml)
[![Optimization Comparison](https://github.com/SyunChann/Web_Project/actions/workflows/optimization-comparison.yml/badge.svg)](https://github.com/SyunChann/Web_Project/actions/workflows/optimization-comparison.yml)
[![Reference Source Check](https://github.com/SyunChann/Web_Project/actions/workflows/reference-source-check.yml/badge.svg)](https://github.com/SyunChann/Web_Project/actions/workflows/reference-source-check.yml)

회귀 테스트 50개 파일(`scripts/*.test.mjs`)이 CI에서 린트·빌드와 함께 실행됩니다.

영화와 게임, 물건, 맛집, 여행과 술에 대한 기록을 사진과 함께 모으는 개인 아카이브입니다. 홈에서 최근 기록과 게임 할인, 일본 날씨, 인천공항 출국장 대기 시간과 환율을 확인할 수 있습니다.

기록을 남기는 데서 그치지 않고, 외부 데이터를 주기적으로 수집해 DB에 쌓고 공개 API와 카카오톡 챗봇으로 다시 제공하는 풀스택 웹 서비스로 운영하고 있습니다. 기획부터 개발, 배포, 운영 자동화까지 혼자 맡고 있습니다.

[취향 보관소 열기](https://syun-archive.vercel.app/) · [하카타·텐진](https://syun-archive.vercel.app/hakata.html) · [모모치 해변](https://syun-archive.vercel.app/fukuoka.html) · [후쿠오카공항](https://syun-archive.vercel.app/airport.html#airport)

## 소식 받기

새 기록과 개발 패치노트는 SNS에서도 전합니다.

- [Instagram @syunarchive_0101](https://www.instagram.com/syunarchive_0101)
- [Threads @syunarchive_0101](https://www.threads.com/@syunarchive_0101)
- [카카오톡 채널 @취향보관소](https://pf.kakao.com/_IxiaDX) — 편의점 신상품, 닭가슴살 최저가, 레시피 검색 챗봇

[![여행 정보와 게임 할인, 3D 도시 산책이 보이는 취향 보관소 홈](docs/screenshots/home.jpg)](https://syun-archive.vercel.app/)

촬영 시점에 인천공항 대기 시간은 ‘조회 지연’으로 표시됐습니다.

## 후쿠오카 3D 도시 산책

홈에서 **3D 도시 산책**을 누르면 하카타·텐진이 열립니다. 상단 탭에서 세 지역을 오갈 수 있습니다. 전경을 둘러보다가 **거리 산책**으로 원하는 장소에 가까이 다가가거나, **도시 체험**에서 20개 코스 중 하나를 골라 걸어보세요.

### [하카타·텐진](https://syun-archive.vercel.app/hakata.html)

[![하카타역에서 나카강을 지나 텐진까지 이어지는 후쿠오카 도심](docs/screenshots/hakata.jpg)](https://syun-archive.vercel.app/hakata.html)

하카타역 광장과 신칸센 승강장을 구경한 뒤 캐널시티 분수와 구시다 신사를 둘러보세요. 도시 시각으로 오후 5시부터 새벽 1시까지는 나카강을 따라 야타이에 불이 켜집니다.

| 나카강 다리 | 나카스 이자카야 거리 |
| --- | --- |
| ![나카강 아치교와 강변 보행로](docs/screenshots/bridge.jpg) | ![해 질 무렵 나카스의 점포와 간판](docs/screenshots/shops.jpg) |

세 지역 모두 **거리 산책**에서 요시노야, 스키야, 마츠야, 야요이켄, 이자카야, 야키토리집을 찾을 수 있습니다. 밤에는 영업 중인 점포와 가로등을 따라 불빛이 이어지고 새벽에는 건물 안의 불빛이 약해집니다.

### [모모치 해변](https://syun-archive.vercel.app/fukuoka.html)

| 여름 해변과 마리존 | 노을 속 후쿠오카 타워 |
| --- | --- |
| ![모모치 해변과 바다 위의 마리존](docs/screenshots/momochi.jpg) | ![해 질 무렵의 후쿠오카 타워](docs/screenshots/tower.jpg) |

해변 데크에서 마리존 부두로 걸어가거나 해안 다리를 건너 보세요. 여름엔 모래사장에 파라솔과 선베드가 놓이고, 겨울엔 낙엽수의 가지가 드러나고 상록수에 눈이 쌓입니다. 바다의 물결에는 시각과 날씨가 반영됩니다.

### [하카타역 동쪽](https://syun-archive.vercel.app/airport.html) · [후쿠오카공항](https://syun-archive.vercel.app/airport.html#airport)

[![후쿠오카공항의 두 활주로와 유도로, 국제선·국내선 터미널](docs/screenshots/airport.jpg)](https://syun-archive.vercel.app/airport.html#airport)

**도시 체험 → 따라가기 → 여객기**를 선택하면 주기장에서 기체를 뒤로 미는 순간부터 유도로 이동, 활주로 앞 대기와 이륙까지 볼 수 있습니다. 공항 셔틀을 따라 두 터미널을 오가거나 국내선 전망 데크에서 활주로를 내려다볼 수도 있습니다.

| 국제선 주기장 | 미카사강 |
| --- | --- |
| ![국제선 주기장의 여객기와 노란색 유도선](docs/screenshots/jet.jpg) | ![하카타역 동쪽 도로와 미카사강 교량](docs/screenshots/mikasa.jpg) |

**거리 산책**에서 공항 순찰로, 활주로 대기선, 국제선 주차동, 관제탑 청사, 공항 소방대와 화물 터미널을 선택할 수 있습니다.

### 조작 방법

| 기능 | 사용법 |
| --- | --- |
| 회전·확대·이동 | 드래그로 회전하고 휠이나 두 손가락으로 확대합니다. 오른쪽 버튼으로 끌거나 두 손가락을 함께 움직여 이동합니다. |
| 건축 산책 | 주요 명소를 차례대로 방문합니다. |
| 눈높이 산책 | **도시 체험 → 눈높이 산책**에서 코스를 고르고 **1인칭 도보 시작**을 누릅니다. ▲·▼ 또는 W·S로 이동하고 드래그로 시선을 바꿉니다. Esc로 종료합니다. |
| 따라가기 | 하카타·텐진의 신칸센, 일반 열차, 시내버스와 나카강 유람선을 따라갑니다. 모모치에서는 해안 버스와 하카타만 요트를, 공항에서는 셔틀과 여객기를 선택할 수 있습니다. |
| 시각·계절 | 1배속으로 **하루 자동 재생**을 켜면 2분에 하루가 흐릅니다. 상단에서 계절과 낮·노을·밤을 바로 바꿀 수 있습니다. |
| 경량 모드·사진 | **경량**을 켜면 그림자, 보행자와 작은 장식이 줄어듭니다. 카메라 버튼을 누르면 현재 풍경을 저장합니다. |

<details>
<summary>지역별 눈높이 산책 코스 20개</summary>

- **하카타·텐진** — 강변 야타이, 구시다 신사, 하카타역 광장, 텐진 상점가, 캐널시티, 나카스 이자카야 거리, 나카강 다리, 텐진 중앙공원
- **모모치** — 해변 데크, 마리존 부두, 모모치 물가, 타워 광장, 박물관 정원, 모모치 식당가, 해안 다리, 해안 산책로
- **하카타역 동쪽·공항** — 하카타역 동쪽, 공항 국제선, 공항 국내선, 국내선 전망 데크

![겨울 구시다 신사 참배길의 나무와 지붕](docs/screenshots/winter.jpg)

</details>

텐진의 오피스 외벽, 나카스의 낮은 상가, 역 주변 호텔과 주거지의 발코니·실외기를 지역별로 구분했습니다. 건물 디테일은 기존 필지 안에 배치합니다.

일부 보행자는 이어진 보행로를 따라 출퇴근, 점심 외출, 관광과 장보기를 합니다. 출퇴근은 오전 7~10시와 오후 5~8시, 점심 외출은 오전 11시~오후 2시에 볼 수 있습니다. 서로 떨어진 보행로 사이로 지름길을 만들지 않습니다.

비가 오면 노면과 보도가 어두워지고 윤기가 생깁니다. 물웅덩이와 점포·가로등의 불빛 번짐, 움직이는 차량의 물보라가 나타나며 점포 처마 아래의 사람들은 비를 피해 기다립니다. 비가 그친 뒤에는 도시 재생 시간에 따라 바닥이 서서히 마릅니다. 경량 모드에서는 물웅덩이·불빛 번짐·물보라를 생략합니다.

**거리 산책 → 역 환승 통로**에서 승강장 계단과 북쪽 개찰 통로를 통해 나온 승객이 버스·택시 승강장에 줄을 서고, 정차 중인 차량에 탑승합니다. 같은 승객의 옷과 짐은 이동하는 동안 유지됩니다. 환승 통로와 운행은 미니어처에 맞춘 모의 연출입니다.

점포에는 업종별 활동이 이어집니다. 편의점에서는 계산 대기와 진열대 보충을, 음식점에서는 입장·식사·퇴장과 배달원 방문을 볼 수 있습니다. 야키토리집의 배기구에서는 영업 중에 연기가 나오며 개점 직전에는 준비, 마감 직후에는 정리하는 직원이 나타납니다. 가까운 점포에서만 세부 장면을 그립니다.

### 지도와 날씨 자료

> 후쿠오카를 재구성한 미니어처입니다. 건물과 상점의 위치, 영업시간, 항공편과 교통 운행은 모의 연출입니다. 실제 길을 찾을 때는 화면 오른쪽 아래의 지도 링크를 이용하세요.

하카타역 동쪽의 주요 도로와 하천, 공원, 유도로, 점포 업종은 [Geofabrik 규슈 추출본](https://download.geofabrik.de/asia/japan/kyushu.html)을 사용합니다. [공항 지도 자료](public/momochi/fukuokaData.js)와 [도심 점포 자료](public/momochi/hakataShops.js)는 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)로 제공합니다. [추출 스크립트](scripts/import-fukuoka.mjs)로 로컬 PBF에서 다시 만들 수 있습니다. 두 활주로는 [OurAirports](https://ourairports.com/data/)의 공개 좌표를 참고했습니다. 지도 실행 중 별도 지도 API를 호출하지 않습니다.

**실제 날씨 연동**은 일본기상청 후쿠오카 지점의 최근 10분 강수량과 당일 예보를 사용합니다. 관측이 없으면 예보를 참고하고, 자료를 받지 못하면 맑음으로 표시한 뒤 10분 후 다시 확인합니다. 도시 시각은 별도로 조절합니다.

## 기록과 생활 정보

| 메뉴 | 주요 기능 |
| --- | --- |
| 콘텐츠 리뷰·기대작 | 영화, 애니, 게임, 드라마의 감상과 보고 싶은 작품을 정리합니다. |
| 상품 리뷰 | 사용 후기와 별점을 남기고 네이버 상품 검색을 연결합니다. |
| 국내·해외 맛집 | 사진과 방문 후기를 목록과 지도에서 찾아봅니다. |
| 해외여행 | 날짜와 시간별로 방문한 장소를 기록하고 동선을 확인합니다. |
| 술 취향 | 시음 기록과 궁금한 술을 모으고 0.5점 단위 평점, 마신 방법과 맛 태그를 남깁니다. |
| 게임 할인 레이더 | CheapShark에서 제공하는 Steam 할인 상품을 검색합니다. 달러 가격은 한국 판매가와 다를 수 있습니다. |
| 일본 여행 날씨 | 일본 주요 도시의 관측 기온, 강수확률과 주간 예보를 확인합니다. |
| 출국·환율 안내 | 인천공항 T1·T2 출국장 대기와 일본행 항공편, 원화 기준 환율과 계산기를 제공합니다. |
| 애니 신작·LCK | 분기별 애니 일정, LCK 경기 일정과 밴픽 분석을 제공합니다. |
| 레시피 | 재료·양념·조리 순서를 정리한 개인 레시피를 분류별로 찾아봅니다. |
| 일본 편의점 신상품 | 패밀리마트·세븐일레븐·로손 공식 목록에서 신상품을 수집해 가격·출시일과 함께 보여줍니다. |
| 닭가슴살 최저가 | 쇼핑몰 가격을 수집해 배송비 포함 100g당 단가 순으로 정렬하고 공개 API로 제공합니다. |
| 카카오톡 챗봇 | 채널 채팅에서 편의점 신상품, 닭가슴살 최저가, 레시피 검색을 카드 UI로 제공합니다. |

이메일 인증 후 글과 사진을 등록할 수 있습니다. 마이페이지에서 프로필 사진과 닉네임, 비밀번호를 관리합니다. 관리자는 콘텐츠와 외부 API의 운영 현황을 확인하고 OpenAPI 문서에서 내부 API의 요청과 응답을 살펴볼 수 있습니다.

닭가슴살 수집 가격은 [공개 API 가이드](docs/chicken-breast-prices-api.md)와 [Postman Collection](docs/chicken-breast-prices.postman_collection.json)을 제공합니다. 인증 없이 조회하며, 한국 시간 당일 최신 수집분을 우선하고 없으면 전날 자료를 반환합니다. 무필터 전체 상품 조회는 최대 100개씩 페이지를 이동합니다.

## 아키텍처

수집 작업이 외부 데이터를 검증해 DB에 쌓으면, Next.js API가 웹·챗봇·SNS에 같은 데이터를 제공합니다.

```mermaid
flowchart TD
    A["수집 작업<br/>쇼핑몰 · 편의점 공식 목록"] -->|"링크·상품명 일치 검증<br/>가격 왜곡 표시 제외"| B[("Supabase PostgreSQL<br/>수집 데이터 + 아카이브 콘텐츠 · RLS")]
    B --> C["Next.js API Routes<br/>공개 조회 API · 카카오 스킬 API · 모니터링 기록"]
    C --> D["웹 프론트엔드"]
    C --> E["카카오톡 챗봇"]
    C --> F["SNS 자동 게시"]
```

- **수집**: 일본 편의점 신상품과 닭가슴살 가격을 주기적으로 수집합니다. 모르는 값은 기본값으로 채우지 않습니다. 예를 들어 배송비가 확인되지 않은 상품은 `null`로 저장해 단가 순위에서 제외합니다.
- **API**: 공개 조회 API와 카카오 스킬 API가 같은 조회 로직을 공유하고, 호출마다 모니터링 기록을 남깁니다. 사용자 발화나 카카오 사용자 ID는 로그에 남기지 않습니다.
- **운영**: 관리자 화면에서 API 문서(OpenAPI)와 API별 상태·응답 시간·7일 통계를 확인합니다.

## 개발·운영에서 겪은 문제와 해결

### 수집 링크가 다른 상품으로 연결된 문제

닭가슴살 구매 링크가 실제 상품과 다르게 수집돼 챗봇에서 "존재하지 않는 상품"이 노출됐습니다. 리스트 카드의 실제 링크를 가져오지 않고 상품 코드를 추정해 URL을 조립한 수집분이 섞인 것이 원인이었습니다. 저장 전에 각 링크를 열어 상품명이 일치하는지 검증하는 단계를 수집 파이프라인에 넣고, URL 조립을 금지하는 규칙으로 만들었습니다.

### 카카오 챗봇 버튼이 폴백으로 떨어진 문제

레시피 목록 항목을 누르면 UUID가 포함된 발화로 돌아가 블록이 매칭하지 못하고 폴백 응답이 나갔습니다. block 액션과 extra로 값을 넘기는 방식도 실제 클릭에서는 서버에 닿지 않아, 버튼을 발화(message) 방식으로 바꾸고 분류·제목 발화 패턴을 관리자센터에 등록했습니다. 검색 결과가 하나이고 제목이 일치하면 목록 대신 상세를 바로 반환하도록 서버도 보완했습니다. 카카오 스킬의 5초 응답 제한에 맞춰 내부 타임아웃은 약 3.8초로 두고, 오류가 나도 200 응답에 안내 문구를 담아 보냅니다.

### 최신 수집분이 조회에서 빠진 문제

재수집분이 실제 저장 시각보다 앞선 `collected_at`으로 저장돼, 최신 배치 조회가 이를 미래 데이터로 보고 제외했습니다. 조회 상한에 15분 오차를 허용하고 회귀 테스트에 상한값 검증을 추가했습니다.

### 검색·공유 미리보기

목록 페이지마다 구분되는 검색 제목·설명·canonical을 부여하고, 상세 글 제목에는 카테고리와 "후기·리뷰" 같은 검색어를 결합했습니다. 3D 지도 정적 페이지에도 OG·Twitter 메타를 넣고 sitemap에 등록했으며, 구조화 데이터의 `sameAs`로 SNS 계정을 연결했습니다.

## 운영 방식

- PR 기반으로 개발합니다. 커밋과 PR 설명은 한국어로 쓰고, CI(린트·빌드·회귀 검사)를 통과한 뒤 머지하고 Vercel 운영 배포까지 확인하는 것을 한 사이클로 봅니다.
- 반복 운영은 자동화했습니다. 패치노트 SNS 게시, 편의점 신상품 수집·게시(캐러셀·스토리·릴스), 가격 수집, 댓글 답글 초안 준비가 주기적으로 돕니다.
- 상품 후기에는 쿠팡 파트너스 제휴 링크를 연동해 수익화를 시험하고 있습니다.

## 기술과 실행 환경

- **Next.js 16 · React 19 · TypeScript**로 App Router와 서버 렌더링을 사용합니다.
- **Three.js · WebGL**로 세 지역을 그립니다. 홈에서는 정적 이미지만 불러오고 지도 진입 시 선택한 지역을 생성합니다. 반복되는 건물과 차량은 인스턴스로 묶고, 여객기는 거리에 따라 모델의 세밀도를 조절합니다.
- **CSS Modules · Tailwind CSS 4 · Lucide**로 반응형 화면과 라이트·다크 테마를 구성합니다.
- **Supabase Auth · PostgreSQL · Storage**로 인증, 글과 사진을 관리하고 RLS로 접근을 제어합니다.
- **GitHub Actions · Vercel**에서 회귀 검사, 빌드와 배포를 실행합니다.
- **카카오톡 챗봇 스킬 API**로 수집 데이터를 채널 채팅 카드 UI에 제공합니다.
- **Vercel Analytics · Speed Insights**로 방문과 성능을 확인합니다.

### 로컬 실행

Node.js 24.22.2 이상 25 미만을 사용합니다. [설정 가이드](docs/SETUP.md)를 참고해 `.env.local`에 필요한 값을 입력하세요.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

[홈](http://localhost:4281/) · [하카타·텐진](http://localhost:4281/hakata.html) · [모모치](http://localhost:4281/fukuoka.html) · [하카타역 동쪽·후쿠오카공항](http://localhost:4281/airport.html)

### 검증

```bash
node --test scripts/*.test.mjs
npm run lint
npm run build
```

Linux에서 Chrome 또는 Chromium을 사용할 수 있으면 빌드 후 `node scripts/check-performance-ui.mjs`로 홈 진입, 지역 전환, 화면 크기별 레이아웃과 지도 조작을 검사할 수 있습니다.

# 닭가슴살 최저가 조회 API v1

외부 사이트에서 수집된 닭가슴살 가격을 비교·표시하기 위한 공개 읽기 전용 API입니다.

- 주소: https://syun-archive.vercel.app/api/v1/chicken-breast-prices
- GET · JSON · 로그인/API 키 불필요 · 가격은 원(KRW), 중량은 g
- 다른 사이트의 브라우저에서도 호출 가능(CORS *). 쿠키와 Supabase 키를 보내지 않습니다.
- 수집된 상품을 저장된 100g당 단가 순으로 제공합니다. 전체 판매처의 실시간 최저가를 보장하거나 주문 시점의 가격을 계산하는 서비스는 아닙니다.

## 빠른 시작 / Postman

Postman에서 GET을 선택하고 다음 주소를 입력합니다. Authorization은 No Auth, Body는 none입니다. 선택 헤더는 Accept: application/json입니다.

```http
GET https://syun-archive.vercel.app/api/v1/chicken-breast-prices?limit=100
```

**브랜드·판매처·카테고리 조건 없는 조회**입니다. 한 번에 최대 100개이며, 전체 수집 상품을 받으려면 아래 페이지 조회를 반복합니다. 파라미터를 생략하면 20개만 반환합니다. all=true 같은 전체 반환 옵션은 없습니다.

```bash
curl --get 'https://syun-archive.vercel.app/api/v1/chicken-breast-prices' \
  --data-urlencode 'limit=100' \
  -H 'Accept: application/json'
```

[Postman Collection](chicken-breast-prices.postman_collection.json)을 Import하면 첫 페이지·다음 페이지·필터 조회 요청을 사용할 수 있습니다. 첫 페이지 응답의 수집 시각과 다음 offset이 컬렉션 변수에 저장됩니다. 다음 페이지는 has_more=true일 때 실행합니다.

## 자료 날짜와 수집 기준

수집은 **한국 시간(Asia/Seoul) 매일 08:00·20:00 예정**입니다. 수집 작업은 별도로 운영되며 API 호출이 수집을 실행하지 않습니다. 예정 시각과 실제 저장 완료 시각은 다를 수 있습니다.

| 상황 | 결과 |
| --- | --- |
| 당일 자료 있음 | 당일 가장 최근 collected_at 수집분 |
| 당일 자료 없음, 전날 자료 있음 | 전날 가장 최근 수집분, is_fallback=true |
| 오늘·전날 모두 없음 | HTTP 200, data=[], 자료 날짜·수집 시각은 null |
| 선택된 수집분에서 필터 결과 없음 | HTTP 200, data=[]; 다른 수집분으로 바꾸지 않음 |
| DB 조회 실패·시간 초과 | HTTP 503; 정상 빈 목록과 구분 |

예를 들어 12월 15일 오전 7시에 호출해 아직 당일 수집이 없다면 12월 14일 자료를 줍니다. meta.date는 호출한 한국 날짜, meta.data_date는 자료의 한국 날짜입니다. 수집 서버의 시계 차이를 고려해 현재보다 최대 15분 앞선 시각까지 허용합니다. 단, 한국 날짜 기준 오늘·전날 범위를 벗어난 자료와 전전날 이전 자료는 조회할 수 없습니다.

## 조회 파라미터

모든 파라미터는 선택이며 같은 이름을 두 번 보내면 오류입니다.

| 이름 | 기본값 / 범위 | 의미 |
| --- | --- | --- |
| limit | 20 / 정수 1–100 | 한 페이지 상품 수 |
| offset | 0 / 정수 0–10000 | 건너뛸 상품 수 |
| brand | 최대 80자, 빈 값 불가 | 응답의 브랜드와 정확히 일치 |
| store | 최대 80자, 빈 값 불가 | 응답의 판매처와 정확히 일치 |
| category | 최대 80자, 빈 값 불가 | 응답의 분류와 정확히 일치. 예: raw_frozen |
| collected_at | 시간대 포함 ISO 8601 | 오늘/전날 범위이며 현재+15분 이내 수집 시각. meta.collected_at을 그대로 재사용 |

필터는 앞뒤 공백을 제거한 뒤 AND로 적용합니다. 부분 검색이 아닙니다. 브랜드·판매처·분류 목록을 제공하는 별도 API는 없으며 실제 응답 값을 사용합니다. 임의 분류명을 지정하면 빈 결과가 나올 수 있습니다. 알 수 없는 파라미터, 중복, 범위 오류는 400입니다.

## 정상 응답 예시

아래는 형식 설명용 예시이며 실제 상품·가격이 아닙니다.

```json
{
  "data": [
    {
      "product_name": "예시 닭가슴살 1kg",
      "brand": "예시 브랜드",
      "store": "예시 판매처",
      "product_url": "https://example.com/product",
      "image_url": "https://example.com/product.jpg",
      "price_krw": 7990,
      "shipping_krw": 3000,
      "total_weight_g": 1000,
      "category": "raw_frozen",
      "price_per_100g": 1099,
      "collected_at": "2026-12-14T08:00:00+09:00"
    }
  ],
  "meta": {
    "currency": "KRW",
    "collected_at": "2026-12-14T08:00:00+09:00",
    "date": "2026-12-14",
    "timezone": "Asia/Seoul",
    "data_date": "2026-12-14",
    "is_fallback": false,
    "collection_schedule_kst": [
      "08:00",
      "20:00"
    ],
    "limit": 100,
    "offset": 0,
    "has_more": false,
    "next_offset": null,
    "sort": "price_per_100g",
    "filters": {}
  }
}
```

### data: 상품 필드

| 필드 | 자료형 | 의미 |
| --- | --- | --- |
| product_name | string | 상품명 |
| brand | string 또는 null | 브랜드; null은 미확인 |
| store | string | 판매처 이름 |
| product_url | string | 원문 상품 주소 |
| image_url | string 또는 null | 수집된 상품 이미지 URL; 미수집이면 null |
| price_krw | number | 수집된 상품 가격(원) |
| shipping_krw | number 또는 null | 수집된 배송비(원); 0은 저장된 0원, null은 미확인 |
| total_weight_g | number | 총 중량(g) |
| category | string | 수집기가 저장한 분류 |
| price_per_100g | number 또는 null | 수집기가 저장한 100g당 비교 단가; API에서 재계산하지 않음 |
| collected_at | string(date-time) | 해당 수집분 시각; UTC 또는 시간대 오프셋을 포함 |

상품 가격과 배송비는 별도 필드입니다. 예시의 1099원은 (7990+3000)/1000×100 값이지만, 모든 상품에 같은 배송 조건이 적용된다는 뜻은 아닙니다. 무료 배송 기준·도서산간·쿠폰·회원 할인 등은 판매처에서 확인해야 합니다. 이미지가 없는 수집분에서는 image_url이 null입니다. 이미지 로딩 실패 시 소비 화면에서 대체 이미지를 표시하세요. 내부 ID와 created_at은 반환하지 않습니다.

정렬은 price_per_100g 오름차순(null 마지막), 동률이면 price_krw와 내부 ID 순입니다. 같은 수집분의 데이터가 유지되는 동안 페이지 순서도 유지됩니다.

### meta: 자료 상태와 페이지 정보

| 필드 | 의미 |
| --- | --- |
| currency / timezone | KRW / Asia/Seoul |
| date | 호출일의 한국 날짜 |
| data_date | 선택한 자료의 한국 날짜; 수집분 없으면 null |
| collected_at | 선택한 수집분 시각; 수집분 없으면 null |
| is_fallback | 전날 수집분이면 true; 수집분 없으면 false |
| collection_schedule_kst | 예정 수집 시간 ["08:00", "20:00"] |
| limit / offset | 현재 페이지 조건 |
| has_more / next_offset | 다음 페이지 존재 여부 / 다음 offset; 마지막이면 null |
| sort | price_per_100g |
| filters | 적용된 brand·store·category만 포함; 무필터는 {} |

전체 건수(total)는 제공하지 않습니다. data=[]이어도 collected_at이 있으면 선택한 수집분은 존재하며 필터 또는 offset 때문에 결과가 없을 수 있습니다.

## 전체 상품을 받는 방법

1. 필터 없이 limit=100으로 첫 페이지를 조회합니다.
2. meta.has_more가 true이면 meta.next_offset으로 이동합니다.
3. 첫 응답의 meta.collected_at을 다음 페이지부터 계속 지정합니다. 20시 수집이 중간에 완료되어도 같은 수집분을 유지합니다.
4. has_more=false이면 종료합니다. 날짜가 바뀌어 고정 수집분이 허용 범위를 벗어나면 처음부터 다시 조회합니다.

```js
async function getAllChickenPrices() {
  const base = "https://syun-archive.vercel.app/api/v1/chicken-breast-prices";
  const data = [];
  let offset = 0;
  let snapshot = null;
  let firstMeta = null;

  while (true) {
    const url = new URL(base);
    url.searchParams.set("limit", "100");
    url.searchParams.set("offset", String(offset));
    if (snapshot) url.searchParams.set("collected_at", snapshot);

    const response = await fetch(url, { credentials: "omit" });
    const body = await response.json();
    if (!response.ok) {
      throw new Error(body.error?.message ?? "가격 조회 실패");
    }

    if (!firstMeta) firstMeta = body.meta;
    data.push(...body.data);
    snapshot = body.meta.collected_at;
    if (!body.meta.has_more) return { data, meta: firstMeta };

    offset = body.meta.next_offset;
    if (!Number.isInteger(offset) || offset > 10000) {
      throw new Error("API의 최대 조회 범위를 넘었습니다. 필터를 나누어 조회하세요.");
    }
  }
}

const result = await getAllChickenPrices();
console.log(result.data, result.meta.data_date, result.meta.is_fallback);
```

반환한 meta는 첫 페이지의 자료 상태입니다. 합친 배열의 개수는 result.data.length로 확인합니다. offset 상한이 있으므로 무제한 대량 내보내기를 제공하는 API는 아닙니다. 시간대의 + 문자는 URLSearchParams 또는 Postman Params 탭으로 인코딩하세요. 직접 URL에 쓸 때는 %2B가 필요합니다.

## 오류와 캐시

| 상태 | error.code | 처리 |
| --- | --- | --- |
| 200 | 없음 | 정상 결과; 빈 배열도 정상 |
| 400 | INVALID_QUERY | 파라미터 수정. 고정 수집 시각이 오래됐으면 첫 페이지부터 다시 조회 |
| 503 | DATA_UNAVAILABLE | DB 미설정·조회 실패·8초 제한 등. 짧게 기다린 뒤 재시도 |

```json
{"error":{"code":"INVALID_QUERY","message":"조회 조건을 확인해 주세요."}}
```

```json
{"error":{"code":"DATA_UNAVAILABLE","message":"가격 데이터를 조회할 수 없습니다."}}
```

정상 응답은 빈 결과를 포함해 브라우저 최대 60초·CDN 최대 300초 캐시되며 요청을 시작한 한국 날짜의 자정에는 만료됩니다. DB 조회 도중 자정을 넘기면 해당 응답은 캐시하지 않습니다. 수집 직후 반영이 최대 5분 늦을 수 있으므로 API를 초 단위로 반복 호출할 필요는 없습니다. 오류는 no-store이며 내부 DB 오류·키를 노출하지 않습니다. OPTIONS 사전 요청은 204입니다.

소비 화면에는 자료 날짜, 전날 대체 여부, 배송비 미확인을 표시하고 원문 상품 주소로 연결하는 것을 권장합니다. API 응답은 결제 가격의 확정값이 아닙니다.

## 운영 설정

[SQL](../supabase/chicken-breast-prices-api.sql)은 기존 chicken_breast_prices 테이블의 조회 권한·인덱스 설정입니다. 소비 사이트에서는 적용할 필요가 없습니다. 기존 수집기의 service_role/postgres 쓰기 권한은 유지합니다.

한 번의 수집분에 속하는 행들은 같은 collected_at을 사용해야 합니다. API는 가장 최근의 정확한 collected_at 값 하나를 선택하므로 수집기가 행마다 다른 시각을 저장하면 한 수집분 전체가 묶이지 않습니다. API가 수집 작업을 예약하거나 완료 여부를 판정하지는 않습니다.

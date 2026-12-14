# 닭가슴살 가격 공개 API v1

배포 후 주소 `https://syun-archive.vercel.app/api/v1/chicken-breast-prices`

로그인·API 키 없이 GET 조회합니다. 브라우저의 다른 출처에서도 호출할 수 있습니다(CORS *, 쿠키 불필요). 수집이나 쓰기 API는 제공하지 않습니다.

## 사용 예

```js
const response = await fetch("https://syun-archive.vercel.app/api/v1/chicken-breast-prices?limit=10&category=raw_frozen");
if (!response.ok) throw new Error("가격 조회 실패");
const { data, meta } = await response.json();
console.log(data, meta.data_date, meta.is_fallback);
```

| 쿼리 | 기본값과 범위 |
| --- | --- |
| limit | 20, 정수 1–100 |
| offset | 0, 정수 0–10000 |
| brand / store / category | 선택, 최대 80자, 정확히 일치하는 값 |
| collected_at | 선택, 오늘/전날 범위의 시간대 포함 ISO 8601 수집 시각. 페이지 이동 시 meta.collected_at을 그대로 지정해 같은 수집분 유지 |

알 수 없는 쿼리·중복 파라미터·잘못된 범위는 400입니다. 한국 시간(Asia/Seoul) 기준 당일 최신 수집분을 사용하며, 당일 자료가 없으면 전날 최신 수집분을 사용합니다. 오늘·전날 모두 없으면 빈 목록입니다. 미래 시각이나 그보다 오래된 자료는 반환하지 않습니다. 수집 시각은 매일 08:00/20:00입니다. 선택한 수집분에 필터를 적용하며, 필터 결과가 없다고 전날로 바꾸지 않습니다.

## 응답

```json
{
  "data": [{
    "product_name": "예시 닭가슴살 1kg", "brand": "예시",
    "store": "예시 판매처", "product_url": "https://example.com/product",
    "price_krw": 7990, "shipping_krw": 3000, "total_weight_g": 1000,
    "category": "raw_frozen", "price_per_100g": 1099,
    "collected_at": "2026-12-14T00:00:00+00:00"
  }],
  "meta": {
    "currency": "KRW", "collected_at": "2026-12-14T00:00:00+00:00",
    "date": "2026-12-14", "timezone": "Asia/Seoul",
    "data_date": "2026-12-14", "is_fallback": false,
    "collection_schedule_kst": ["08:00", "20:00"], "limit": 10, "offset": 0,
    "has_more": false, "next_offset": null,
    "sort": "price_per_100g", "filters": {"category": "raw_frozen"}
  }
}
```

price_per_100g는 수집기가 저장한 비교 단가를 그대로 제공합니다. 샘플은 배송비가 포함된 계산값이지만, 모든 판매처의 배송 조건을 API가 재계산하거나 보증하지 않습니다. shipping_krw의 null은 무료 배송이 아닌 미확인입니다. 단가 null은 마지막으로 정렬하며 동률은 상품 가격·내부 ID 순으로 고정합니다. 반환값은 필드 목록을 명시해 제한하고 내부 ID·created_at은 노출하지 않습니다.

meta.date는 호출일의 한국 날짜, data_date는 실제 자료의 한국 날짜입니다. is_fallback=true면 전날 자료이므로 소비 사이트에서 표시해 주세요. 조회 가능한 수집 이력이 없으면 data=[], collected_at=null, data_date=null, is_fallback=false입니다. 정상 결과는 브라우저 최대 60초·CDN 최대 300초 캐시되며 한국 날짜 변경 시각에 만료됩니다. 따라서 수집 직후에는 최대 5분의 반영 지연이 있을 수 있습니다.  실시간 결제 가격은 판매처에서 확인해야 합니다.

성공 200, 파라미터 오류 400(INVALID_QUERY), DB 미설정·조회 실패·시간 초과 503(DATA_UNAVAILABLE). 오류는 no-store이며 DB 오류 내용·키는 반환하지 않습니다. OPTIONS는 204입니다. 다음 페이지는 has_more와 next_offset을 사용하세요.

## 데이터베이스

기존 테이블에 `supabase/chicken-breast-prices-api.sql`을 적용합니다. 익명·로그인 사용자는 SELECT만 허용하며 기존 service_role/postgres 수집 권한은 유지합니다. API 키나 service_role 키를 소비 사이트에 전달할 필요가 없습니다.

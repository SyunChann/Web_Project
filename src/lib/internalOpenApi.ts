import "server-only";

const json = (schema: object, example?: object) => ({ "application/json": { schema, ...(example ? { example } : {}) } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

// 실제 Route Handler만 기재함. Server Actions와 서버 직접 조회는 관리자 페이지에서 별도 안내함.
export const internalOpenApi = {
  openapi: "3.0.3",
  info: {
    title: "취향 보관소 내부 API",
    version: "1.0.0",
    description: `현재 사이트가 제공하는 조회 API와 작성자 이미지 조회 명세입니다.

- 문서와 명세 JSON은 관리자만 볼 수 있습니다.
- 아래 공개 API 자체는 로그인 없이 조회할 수 있습니다.
- 이 문서에서는 애니 신작·닭가슴살 가격 GET 조회를 직접 실행할 수 있습니다. 작성자 사진은 이미지용 리다이렉트 명세를 제공합니다.

항공편·혼잡도·환율 등도 외부 API를 사용합니다. 다만 Next.js 서버에서 직접 호출하므로 이 사이트의 별도 JSON API로 등록되어 있지 않습니다.

외부 API의 장애·응답시간 기록은 관리자 메뉴의 **외부 API 현황**에서 확인하세요.`,
  },
  servers: [{ url: "/", description: "현재 접속한 사이트" }],
  tags: [{ name: "이미지 사본", description: "자체 이미지 최적화 · 문서에서 직접 실행하지 않음" },{ name: "닭가슴살 가격", description: "외부 사이트용 수집 가격 공개 조회" },{name:"작성자 사진",description:"공개 글 작성자 사진 조회"},{ name: "애니 신작", description: "AniList 연동 일정 조회" }, { name: "회원가입", description: "닉네임 사용 가능 여부 확인" }, { name: "카카오 챗봇", description: "카카오톡 챗봇 스킬 서버 응답" }],
  paths: {
    "/api/images": {
      get: {
        tags: ["이미지 사본"],
        operationId: "getOptimizedImage",
        summary: "공개 이미지의 자체 WebP 사본 조회",
        security: [],
        description: "사이트 이미지 로더용입니다. 허용한 공식 이미지 경로와 공개 글 사진만 처리하며 비공개 프로필·서명 URL·임의 호스트는 거부합니다. 원본을 보존하고 크기별 WebP 사본을 별도 저장소에 재사용합니다. GIF 등 애니메이션·변환 이득이 없는 사진·원본 조회나 변환 장애는 원본으로 이동합니다. Vercel Image Optimization을 사용하지 않습니다. 요청별 DB 모니터링 기록을 쌓지 않으며 문서에서 직접 실행하지 않습니다.",
        parameters: [
          { name: "src", in: "query", required: true, schema: { type: "string", format: "uri", maxLength: 2048 }, description: "허용한 공개 원본 HTTPS 이미지 주소" },
          { name: "w", in: "query", required: true, schema: { type: "integer", enum: [96, 256, 384, 640, 960, 1280, 1920] }, description: "최대 너비. 높이는 최대 1920px이며 비율 유지, 확대하지 않음." },
        ],
        responses: {
          "200": { description: "압축 WebP. 사본 저장소 장애·미설정 시에도 변환 결과를 반환합니다.", content: { "image/webp": { schema: { type: "string", format: "binary" } } } },
          "307": { description: "이미 저장한 사본 또는 보존할 원본으로 이동", headers: { Location: { schema: { type: "string", format: "uri" } } } },
          "400": { description: "허용하지 않은 주소·크기·중복 또는 추가 파라미터" },
        },
      },
    },
    "/api/v1/chicken-breast-prices": {
  "get": {
    "tags": [
      "닭가슴살 가격"
    ],
    "operationId": "getChickenBreastPrices",
    "summary": "닭가슴살 최신 수집 가격 · 외부 사이트용 공개 조회",
    "security": [],
    "description": "**인증·기본 조회**\n\n로그인/API 키 없이 GET합니다. CORS *이며 쿠키·Supabase 키는 필요 없습니다.\n필터 없이 조회: https://syun-archive.vercel.app/api/v1/chicken-breast-prices?limit=100\n\n**날짜·수집**\n\n한국 시간 매일 08:00·20:00 수집 예정입니다. API가 수집을 실행하지 않습니다.\n당일 최신 collected_at을 사용하고 없으면 전날 최신 수집분을 줍니다. 오늘·전날 모두 없으면 200과 빈 data입니다.\nmeta.date는 호출일, data_date는 자료 날짜, is_fallback은 전날 자료 여부입니다.\n선택한 수집분에 필터를 적용하며 결과가 없다고 전날로 바꾸지 않습니다.\n\n**전체 조회**\n\n기본 20개, 최대 100개입니다. has_more=true이면 next_offset으로 반복하고 첫 응답의 collected_at을 고정합니다.\nall=true 옵션과 전체 건수(total)는 없습니다. offset은 10000까지입니다. 한국 날짜 변경으로 고정 수집분이 허용 범위를 벗어나면 첫 페이지부터 다시 조회하세요.\n시간대의 +는 URL 인코딩해야 합니다.\n\n**가격 해석**\n\n100g당 저장 단가 오름차순(null 마지막), 동률이면 상품 가격·내부 ID 순입니다.\nshipping_krw=null은 미확인이며 무료 배송이 아닙니다. 단가를 API가 재계산하지 않습니다.\n수집된 상품 범위의 비교 정보이며 전체 판매처의 실시간 최저가를 보장하지 않습니다. 실제 결제 가격은 판매처에서 확인하세요.\n\n정상·빈 응답은 요청일의 한국 자정을 넘기지 않고 최대 5분 캐시되어 수집 직후 반영이 지연될 수 있습니다. DB 오류와 키는 노출하지 않습니다.\n\n[전체 조회 코드와 필드 설명](https://github.com/SyunChann/Web_Project/blob/main/docs/chicken-breast-prices-api.md) · [Postman Collection](https://github.com/SyunChann/Web_Project/blob/main/docs/chicken-breast-prices.postman_collection.json)",
    "parameters": [
      {
        "name": "limit",
        "in": "query",
        "description": "페이지 크기. 한 번에 전부 반환하는 옵션은 없음.",
        "schema": {
          "type": "integer",
          "minimum": 1,
          "maximum": 100,
          "default": 20
        },
        "example": 100
      },
      {
        "name": "offset",
        "in": "query",
        "description": "건너뛸 상품 수. 다음 페이지는 meta.next_offset 사용.",
        "schema": {
          "type": "integer",
          "minimum": 0,
          "maximum": 10000,
          "default": 0
        }
      },
      {
        "name": "brand",
        "in": "query",
        "description": "앞뒤 공백 제거 후 정확 일치. 다른 필터와 AND. 실제 응답 값을 사용.",
        "schema": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        }
      },
      {
        "name": "store",
        "in": "query",
        "description": "앞뒤 공백 제거 후 정확 일치. 다른 필터와 AND. 실제 응답 값을 사용.",
        "schema": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        }
      },
      {
        "name": "category",
        "in": "query",
        "description": "앞뒤 공백 제거 후 정확 일치. 다른 필터와 AND. 실제 응답 값을 사용.",
        "schema": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        }
      },
      {
        "name": "collected_at",
        "in": "query",
        "description": "한국 날짜 오늘·전날이며 현재보다 최대 15분 앞선 시각까지 허용. 다음 페이지는 첫 응답의 meta.collected_at 그대로 사용.",
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      }
    ],
    "responses": {
      "200": {
        "description": "정상. 빈 data도 성공이며 meta로 수집분 존재 여부 확인.",
        "headers": {
          "Access-Control-Allow-Origin": {
            "schema": {
              "type": "string",
              "enum": [
                "*"
              ]
            },
            "description": "다른 出처의 인증 없는 GET 허용"
          },
          "Cache-Control": {
            "schema": {
              "type": "string"
            },
            "description": "정상 최대 max-age=60, s-maxage=300; 한국 자정 만료. 오류는 no-store"
          }
        },
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ChickenPricesResponse"
            },
            "examples": {
              "latest": {
                "summary": "당일 최신 자료 (설명용 예시)",
                "value": {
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
              },
              "fallback": {
                "summary": "전날 대체 자료",
                "value": {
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
                    "date": "2026-12-15",
                    "timezone": "Asia/Seoul",
                    "data_date": "2026-12-14",
                    "is_fallback": true,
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
              },
              "empty": {
                "summary": "오늘·전날 자료 없음",
                "value": {
                  "data": [],
                  "meta": {
                    "currency": "KRW",
                    "collected_at": null,
                    "date": "2026-12-14",
                    "timezone": "Asia/Seoul",
                    "data_date": null,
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
              }
            }
          }
        }
      },
      "400": {
        "description": "잘못되거나 중복된 파라미터, 범위 밖 수집 시각. 쿼리를 수정하세요.",
        "headers": {
          "Access-Control-Allow-Origin": {
            "schema": {
              "type": "string",
              "enum": [
                "*"
              ]
            },
            "description": "다른 出처의 인증 없는 GET 허용"
          },
          "Cache-Control": {
            "schema": {
              "type": "string"
            },
            "description": "정상 최대 max-age=60, s-maxage=300; 한국 자정 만료. 오류는 no-store"
          }
        },
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ChickenPricesError"
            },
            "example": {
              "error": {
                "code": "INVALID_QUERY",
                "message": "조회 조건을 확인해 주세요."
              }
            }
          }
        }
      },
      "503": {
        "description": "DB 미설정·조회 실패·8초 제한 등. 잠시 후 재시도하세요.",
        "headers": {
          "Access-Control-Allow-Origin": {
            "schema": {
              "type": "string",
              "enum": [
                "*"
              ]
            },
            "description": "다른 出처의 인증 없는 GET 허용"
          },
          "Cache-Control": {
            "schema": {
              "type": "string"
            },
            "description": "정상 최대 max-age=60, s-maxage=300; 한국 자정 만료. 오류는 no-store"
          }
        },
        "content": {
          "application/json": {
            "schema": {
              "$ref": "#/components/schemas/ChickenPricesError"
            },
            "example": {
              "error": {
                "code": "DATA_UNAVAILABLE",
                "message": "가격 데이터를 조회할 수 없습니다."
              }
            }
          }
        }
      }
    }
  }
},
    "/api/fukuoka/weather": {
      get: {
        operationId: "getFukuokaWeather", summary: "후쿠오카 지도용 일본기상청 강수 관측과 하늘 예보", security: [],
        responses: {
          "200": { description: "10분 강수량은 mm 단위입니다. 관측이 없으면 당일 예보를 사용합니다.", content: json({
            type: "object", required: ["condition", "observedAt", "issuedAt", "rain10m"],
            properties: {
              condition: { type: "string", enum: ["rain", "clear", "cloud"] },
              observedAt: { type: "string", format: "date-time", nullable: true },
              issuedAt: { type: "string", format: "date-time", nullable: true },
              rain10m: { type: "number", nullable: true, minimum: 0 },
            },
          }) },
          "503": { description: "후쿠오카 날씨 자료 없음" },
        },
      },
    },
    "/api/authors/avatar": {
      get: {
        tags: ["작성자 사진"], operationId: "getAuthorAvatar", summary: "작성자 프로필 사진 조회", security: [],
        description: "작성자 ID 또는 닉네임으로 프로필 사진의 임시 URL에 이동합니다. 이메일·소개·인증 정보는 반환하지 않습니다. 사진이 없으면 기본 아이콘을 표시합니다.",
        parameters: [{name:"author_id",in:"query",schema:{type:"string",format:"uuid"},description:"작성자 ID. 지정 시 닉네임보다 우선합니다."},{name:"nickname",in:"query",schema:{type:"string",minLength:2,maxLength:16},description:"ID가 없을 때 사용할 현재 닉네임"}],
        responses: {"307":{description:"수명이 제한된 Storage 사진 URL로 이동"},"400":{description:"조회 값 형식 오류"},"404":{description:"프로필 사진 없음"},"503":{description:"사진 조회 지연"}},
      },
    },
    "/api/anilist/releases": {
      get: {
        tags: ["애니 신작"], operationId: "getAnimeReleases", summary: "연도·분기별 애니 신작 조회", security: [],
        description: `**조회 방식**

로그인 없이 조회합니다. 서버에서 AniList GraphQL을 호출하며 정상 결과는 최대 6시간 캐시합니다.

**조회 조건**

- year 생략·범위 오류: 서버의 현재 연도로 처리합니다.
- quarter 생략·범위 오류: 서버의 현재 분기로 처리합니다.
- quarter는 1~4 정수만 허용하며 소수 등 잘못된 값은 현재 분기로 처리합니다.

**빈 목록과 오류**

외부 조회 실패도 HTTP 200의 빈 items로 반환합니다. 일정 없음과 외부 API 장애를 이 응답만으로 구분할 수 없습니다.`,
        parameters: [
          { name: "year", in: "query", required: false, description: "조회 연도. 생략 시 서버의 현재 연도.", schema: { type: "integer", minimum: 2000, maximum: 2100 }, example: 2026 },
          { name: "quarter", in: "query", required: false, description: "- 1분기: 1~3월\n- 2분기: 4~6월\n- 3분기: 7~9월\n- 4분기: 10~12월\n\n생략 시 서버의 현재 분기.", schema: { type: "integer", enum: [1, 2, 3, 4] }, example: 4 },
        ],
        responses: {
          "200": { description: "조회 결과. 일정 없음·외부 조회 실패 시 items는 빈 배열.", content: json(ref("AnimeReleases"), { year: 2026, quarter: 4, items: [{ id: 12345, title: "샘플 애니메이션", genres: ["Drama"], coverImage: null, releaseYear: 2026, releaseMonth: 10, releaseDay: null, siteUrl: null }] }) },
        },
        "x-upstream": "AniList GraphQL (운영 현황 서비스 ID: anilist)",
      },
    },
    "/api/account/nickname": {
      post: {
        tags: ["회원가입"], operationId: "checkNicknameAvailability", summary: "닉네임 사용 가능 여부 확인", security: [],
        description: `**조회 방식**

로그인 없이 Supabase DB의 nickname_available_v1을 조회합니다. 닉네임 데이터는 변경하지 않습니다. 요청 횟수는 서버 전용 DB에 임시 집계하며 원본 IP는 저장하지 않습니다.

**닉네임 규칙**

- 한글·영문·숫자·_·- 조합으로 2~16자입니다.
- 앞뒤 공백은 자동 제거하지 않습니다.
- admin·administrator·관리자·운영자·탈퇴한회원은 대소문자와 관계없이 사용할 수 없습니다.

**확인 결과**

중복 확인은 닉네임을 예약하지 않습니다. 가입 완료 시 최종 확정됩니다.

문서에서는 POST 실행을 제공하지 않습니다. 모든 응답은 Cache-Control: no-store입니다.`,
        requestBody: { required: true, content: json(ref("NicknameRequest"), { nickname: "술친구_01" }) },
        responses: {
          "200": { description: "사용 가능 여부를 반환합니다.\n\n이미 사용 중인 경우에도 HTTP 200이며 available은 false입니다.", content: json(ref("NicknameAvailability"), { available: true, message: "사용할 수 있습니다. 가입 완료 시 최종 확정됩니다." }) },
          "400": { description: "닉네임 형식·예약 이름 오류 또는 잘못된 JSON입니다.", content: json(ref("NicknameValidationError"), { available: false, message: "한글·영문·숫자·_·- 조합으로 2~16자 입력해 주세요. 운영자 이름은 사용할 수 없습니다." }) },
          "413": { description: "실제 요청 본문이 1024바이트를 초과했습니다.", content: json(ref("MessageError")) },
          "429": { description: "IP당 분당 30회 또는 전체 분당 600회 한도 초과입니다. Retry-After에 재시도 대기 시간이 표시됩니다.", headers: { "Retry-After": { schema: { type: "integer", minimum: 1, maximum: 60 } } }, content: json(ref("MessageError")) },
          "503": { description: "DB 또는 호출 제한 저장소 연결·설정 오류입니다.", content: json(ref("MessageError"), { message: "중복 확인을 완료하지 못했습니다. 잠시 후 시도해 주세요." }) },
        },
        "x-upstream": "Supabase PostgreSQL RPC (외부 HTTP API 운영 통계와 별도)",
      },
    },
    "/api/kakao/skills/japan-convenience": {
      post: {
        tags: ["카카오 챗봇"], operationId: "kakaoConvenienceSkill", summary: "일본 편의점 신상품 챗봇 스킬", security: [],
        description: "체인별 일본 편의점 신상품을 카드로 제공합니다. 카카오 챗봇 스킬 서버 규격으로 POST JSON을 받아 version 2.0 템플릿으로 응답합니다. 오류·빈 결과여도 HTTP 200 안내 문구를 반환하고, 발화와 사용자 ID는 로그에 남기지 않습니다. 문서에서는 POST 실행을 제공하지 않습니다.",
        parameters: [{ name: "x-kakao-skill-secret", in: "header", required: false, description: "서버에 KAKAO_SKILL_SECRET이 설정된 경우에만 비교하는 스킬 헤더값", schema: { type: "string" } }],
        requestBody: { required: false, content: json({ type: "object", properties: { action: { type: "object", description: "스킬 파라미터와 clientExtra" }, userRequest: { type: "object", description: "사용자 발화 등 카카오 요청 정보" } } }) },
        responses: {
          "200": { description: "카카오 스킬 응답 템플릿. 조회 실패·빈 결과도 안내 문구로 반환합니다.", content: json({ type: "object", required: ["version", "template"], properties: { version: { type: "string", enum: ["2.0"] }, template: { type: "object", required: ["outputs"], properties: { outputs: { type: "array", minItems: 1, maxItems: 3, items: { type: "object" } }, quickReplies: { type: "array", maxItems: 10, items: { type: "object" } } } } } }) },
        },
      },
    },
    "/api/kakao/skills/chicken-breast-prices": {
      post: {
        tags: ["카카오 챗봇"], operationId: "kakaoChickenSkill", summary: "닭가슴살 최저가 챗봇 스킬", security: [],
        description: "최신 수집 닭가슴살 가격을 카드로 제공합니다. 카카오 챗봇 스킬 서버 규격으로 POST JSON을 받아 version 2.0 템플릿으로 응답합니다. 오류·빈 결과여도 HTTP 200 안내 문구를 반환하고, 발화와 사용자 ID는 로그에 남기지 않습니다. 문서에서는 POST 실행을 제공하지 않습니다.",
        parameters: [{ name: "x-kakao-skill-secret", in: "header", required: false, description: "서버에 KAKAO_SKILL_SECRET이 설정된 경우에만 비교하는 스킬 헤더값", schema: { type: "string" } }],
        requestBody: { required: false, content: json({ type: "object", properties: { action: { type: "object", description: "스킬 파라미터와 clientExtra" }, userRequest: { type: "object", description: "사용자 발화 등 카카오 요청 정보" } } }) },
        responses: {
          "200": { description: "카카오 스킬 응답 템플릿. 조회 실패·빈 결과도 안내 문구로 반환합니다.", content: json({ type: "object", required: ["version", "template"], properties: { version: { type: "string", enum: ["2.0"] }, template: { type: "object", required: ["outputs"], properties: { outputs: { type: "array", minItems: 1, maxItems: 3, items: { type: "object" } }, quickReplies: { type: "array", maxItems: 10, items: { type: "object" } } } } } }) },
        },
      },
    },
    "/api/kakao/skills/recipes": {
      post: {
        tags: ["카카오 챗봇"], operationId: "kakaoRecipesSkill", summary: "요리 레시피 검색 챗봇 스킬", security: [],
        description: "레시피 검색 결과와 상세를 제공합니다. 카카오 챗봇 스킬 서버 규격으로 POST JSON을 받아 version 2.0 템플릿으로 응답합니다. 오류·빈 결과여도 HTTP 200 안내 문구를 반환하고, 발화와 사용자 ID는 로그에 남기지 않습니다. 문서에서는 POST 실행을 제공하지 않습니다.",
        parameters: [{ name: "x-kakao-skill-secret", in: "header", required: false, description: "서버에 KAKAO_SKILL_SECRET이 설정된 경우에만 비교하는 스킬 헤더값", schema: { type: "string" } }],
        requestBody: { required: false, content: json({ type: "object", properties: { action: { type: "object", description: "스킬 파라미터와 clientExtra" }, userRequest: { type: "object", description: "사용자 발화 등 카카오 요청 정보" } } }) },
        responses: {
          "200": { description: "카카오 스킬 응답 템플릿. 조회 실패·빈 결과도 안내 문구로 반환합니다.", content: json({ type: "object", required: ["version", "template"], properties: { version: { type: "string", enum: ["2.0"] }, template: { type: "object", required: ["outputs"], properties: { outputs: { type: "array", minItems: 1, maxItems: 3, items: { type: "object" } }, quickReplies: { type: "array", maxItems: 10, items: { type: "object" } } } } } }) },
        },
      },
    },
  },
  components: { schemas: {
ChickenBreastPrice: {
  "type": "object",
  "required": [
    "product_name",
    "brand",
    "store",
    "product_url",
    "image_url",
    "price_krw",
    "shipping_krw",
    "total_weight_g",
    "category",
    "price_per_100g",
    "collected_at"
  ],
  "properties": {
    "product_name": {
      "type": "string",
      "description": "상품명"
    },
    "brand": {
      "type": "string",
      "description": "브랜드. 미확인이면 null",
      "nullable": true
    },
    "store": {
      "type": "string",
      "description": "판매처"
    },
    "product_url": {
      "type": "string",
      "description": "원문 상품 주소",
      "format": "uri"
    },
    "image_url": {
      "type": "string",
      "format": "uri",
      "nullable": true,
      "description": "수집된 상품 이미지 URL. 미수집이면 null; 소비 화면에서 로딩 실패 시 대체 이미지 표시"
    },
    "price_krw": {
      "type": "number",
      "description": "상품 가격(원)"
    },
    "shipping_krw": {
      "type": "number",
      "description": "배송비(원). null은 미확인으로 무료 배송과 다름",
      "nullable": true
    },
    "total_weight_g": {
      "type": "number",
      "description": "총 중량(g)"
    },
    "category": {
      "type": "string",
      "description": "수집기가 저장한 분류. 별도 고정 열거 목록 없음"
    },
    "price_per_100g": {
      "type": "number",
      "description": "수집기에 저장된 100g당 비교 단가. API에서 배송 조건 등을 재계산하지 않음",
      "nullable": true
    },
    "collected_at": {
      "type": "string",
      "description": "같은 수집분을 식별하는 시각. 시간대 포함 ISO 8601",
      "format": "date-time"
    }
  }
},
ChickenPriceMeta: {
  "type": "object",
  "required": [
    "currency",
    "collected_at",
    "date",
    "timezone",
    "data_date",
    "is_fallback",
    "collection_schedule_kst",
    "limit",
    "offset",
    "has_more",
    "next_offset",
    "sort",
    "filters"
  ],
  "properties": {
    "currency": {
      "type": "string",
      "enum": [
        "KRW"
      ]
    },
    "collected_at": {
      "type": "string",
      "format": "date-time",
      "nullable": true,
      "description": "선택한 수집분. 다음 페이지에도 그대로 지정; 수집분 없으면 null"
    },
    "date": {
      "type": "string",
      "format": "date",
      "description": "호출일의 한국 날짜"
    },
    "timezone": {
      "type": "string",
      "enum": [
        "Asia/Seoul"
      ]
    },
    "data_date": {
      "type": "string",
      "format": "date",
      "nullable": true,
      "description": "자료의 한국 날짜. 수집분 없으면 null"
    },
    "is_fallback": {
      "type": "boolean",
      "description": "전날 자료 사용 여부. 수집분 없으면 false"
    },
    "collection_schedule_kst": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "예정 수집 시간. 실제 저장 완료 시각과 다를 수 있음"
    },
    "limit": {
      "type": "integer",
      "minimum": 1,
      "maximum": 100
    },
    "offset": {
      "type": "integer",
      "minimum": 0,
      "maximum": 10000
    },
    "has_more": {
      "type": "boolean"
    },
    "next_offset": {
      "type": "integer",
      "nullable": true,
      "description": "다음 요청의 offset. 마지막 페이지면 null; 10000 초과 시 필터로 조회 범위를 나눔"
    },
    "sort": {
      "type": "string",
      "enum": [
        "price_per_100g"
      ]
    },
    "filters": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "brand": {
          "type": "string"
        },
        "store": {
          "type": "string"
        },
        "category": {
          "type": "string"
        }
      },
      "description": "적용된 정확 일치 필터만 포함. 무필터는 {}"
    }
  }
},
ChickenPricesResponse: {
  "type": "object",
  "required": [
    "data",
    "meta"
  ],
  "properties": {
    "data": {
      "type": "array",
      "items": {
        "$ref": "#/components/schemas/ChickenBreastPrice"
      }
    },
    "meta": {
      "$ref": "#/components/schemas/ChickenPriceMeta"
    }
  }
},
ChickenPricesError: {
  "type": "object",
  "required": [
    "error"
  ],
  "properties": {
    "error": {
      "type": "object",
      "required": [
        "code",
        "message"
      ],
      "properties": {
        "code": {
          "type": "string",
          "enum": [
            "INVALID_QUERY",
            "DATA_UNAVAILABLE"
          ]
        },
        "message": {
          "type": "string"
        }
      }
    }
  }
},

    AnimeReleases: { type: "object", required: ["year", "quarter", "items"], properties: {
      year: { type: "integer" }, quarter: { type: "number", minimum: 1, maximum: 4, description: "정상 요청은 정수 분기. 기존 핸들러는 소수 입력도 그대로 반환할 수 있음." }, items: { type: "array", items: ref("AnimeRelease") },
    } },
    AnimeRelease: { type: "object", required: ["id", "title", "genres", "coverImage", "releaseYear", "releaseMonth", "releaseDay", "siteUrl"], properties: {
      id: { type: "integer" }, title: { type: "string" }, genres: { type: "array", items: { type: "string" } },
      coverImage: { type: "string", nullable: true }, releaseYear: { type: "integer" }, releaseMonth: { type: "integer", minimum: 1, maximum: 12 },
      releaseDay: { type: "integer", nullable: true, minimum: 1, maximum: 31 }, siteUrl: { type: "string", nullable: true },
    } },
    NicknameRequest: { type: "object", required: ["nickname"], properties: { nickname: { type: "string", minLength: 2, maxLength: 16, pattern: "^[가-힣A-Za-z0-9_-]{2,16}$", description: "예약 이름 제외. 공백 불가." } } },
    NicknameAvailability: { type: "object", required: ["available", "message"], properties: { available: { type: "boolean" }, message: { type: "string" } } },
    NicknameValidationError: { type: "object", required: ["message"], properties: { available: { type: "boolean", enum: [false] }, message: { type: "string" } } },
    MessageError: { type: "object", required: ["message"], properties: { message: { type: "string" } } },
  } },
};

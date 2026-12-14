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
- 이 문서에서는 애니 신작 GET 조회만 직접 실행할 수 있습니다. 작성자 사진은 이미지용 리다이렉트 명세를 제공합니다.

항공편·혼잡도·환율 등도 외부 API를 사용합니다. 다만 Next.js 서버에서 직접 호출하므로 이 사이트의 별도 JSON API로 등록되어 있지 않습니다.

외부 API의 장애·응답시간 기록은 관리자 메뉴의 **외부 API 현황**에서 확인하세요.`,
  },
  servers: [{ url: "/", description: "현재 접속한 사이트" }],
  tags: [{name:"작성자 사진",description:"공개 글 작성자 사진 조회"},{ name: "애니 신작", description: "AniList 연동 일정 조회" }, { name: "회원가입", description: "닉네임 사용 가능 여부 확인" }],
  paths: {
    "/api/v1/chicken-breast-prices": {
      get: {
        operationId: "getChickenBreastPrices", summary: "외부 사이트용 닭가슴살 최신 수집 가격", security: [],
        description: "CORS * 공개 읽기 전용 API. 한국 시간 당일 최신 수집분을 사용하고 없으면 전날 최신분으로 대체합니다. 오늘·전날 모두 없으면 빈 배열입니다. 선택한 collected_at 수집분을 100g당 저장 단가 오름차순으로 조회합니다. collected_at을 재사용해 페이지 조회의 수집분을 고정할 수 있습니다. 배송비 null은 미확인입니다. 자세한 예시는 docs/chicken-breast-prices-api.md를 참고하세요.",
        parameters: [
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 } },
          { name: "offset", in: "query", schema: { type: "integer", minimum: 0, maximum: 10000, default: 0 } },
          ...["brand", "store", "category"].map(name => ({ name, in: "query", schema: { type: "string", maxLength: 80 } })),
          { name: "collected_at", in: "query", schema: { type: "string", format: "date-time" } },
        ],
        responses: {
          "200": { description: "data 가격 배열과 meta 호출일·자료 날짜·전날 대체 여부·수집 시각·페이지 정보. 빈 데이터도 200.", content: json({ type: "object", required: ["data", "meta"], properties: { data: { type: "array", items: { type: "object" } }, meta: { type: "object" } } }) },
          "400": { description: "INVALID_QUERY · 잘못되거나 중복된 조회 조건" },
          "503": { description: "DATA_UNAVAILABLE · DB 미설정, 조회 실패 또는 시간 초과" },
        },
      },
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
  },
  components: { schemas: {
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

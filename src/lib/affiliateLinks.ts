/** 상품 리뷰 글별 쿠팡 파트너스 제휴 링크. 키는 merchandise_reviews id. */
export type MerchandiseAffiliateLink = {
  url: string;
  label: string;
  /** 쿠팡 파트너스 이미지+텍스트 iframe 태그. 있으면 버튼 대신 표시한다. */
  iframe?: { src: string; width: number; height: number };
};

export const merchandiseAffiliateLinks: Record<string, MerchandiseAffiliateLink> = {
  // 버즈3프로 후기: 다음 모델인 버즈4프로 추천 링크
  "3-1": {
    url: "https://link.coupang.com/a/jzQIFbI9Zs",
    label: "다음 모델인 버즈4프로 보기",
    iframe: { src: "https://coupa.ng/cr08qL", width: 120, height: 240 },
  },
  "demo-20261211-keyboard": {
    url: "https://coupa.ng/cr09Zh",
    label: "키크론 K2 무선 기계식 키보드 V2 보기",
    iframe: { src: "https://coupa.ng/cr09Zh", width: 120, height: 240 },
  },
  "demo-20261211-pouch": {
    url: "https://coupa.ng/cr0915",
    label: "앤커 나노 충전기 30W 보기",
    iframe: { src: "https://coupa.ng/cr0915", width: 120, height: 240 },
  },
  "demo-20261211-cream": {
    url: "https://coupa.ng/cr093h",
    label: "세라비 모이스처라이징 크림 보기",
    iframe: { src: "https://coupa.ng/cr093h", width: 120, height: 240 },
  },
  "demo-20261211-mat": {
    url: "https://coupa.ng/cr094F",
    label: "만두카 PRO 요가 매트 6mm 보기",
    iframe: { src: "https://coupa.ng/cr094F", width: 120, height: 240 },
  },
  "demo-20261211-tumbler": {
    url: "https://coupa.ng/cr0978",
    label: "클린켄틴 클래식 18oz 워터보틀 보기",
    iframe: { src: "https://coupa.ng/cr0978", width: 120, height: 240 },
  },
};

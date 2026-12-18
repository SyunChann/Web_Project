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
};

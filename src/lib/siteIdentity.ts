import { getSiteUrl } from "@/lib/siteUrl";

export const siteName = "취향 보관소";
export const homeSearchTitle = "취향 보관소 | 리뷰·맛집·여행·술 기록";
export const siteShareDescription = "콘텐츠·맛집·여행·술 기록부터 게임 할인, 일본 날씨·출국·환율 정보까지.";
export const siteDescription = "콘텐츠·맛집·여행·술 기록과 게임 할인, 일본 날씨·인천공항 출국·환율 정보를 모은 취향 보관소입니다.";

export function websiteStructuredData() {
  const url = new URL("/", getSiteUrl()).href;
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${url}#website`,
    name: siteName,
    alternateName: ["취향보관소", "Syun Archive"],
    url,
    description: siteDescription,
    inLanguage: "ko-KR",
    sameAs: [
      "https://www.instagram.com/syunarchive_0101",
      "https://www.threads.com/@syunarchive_0101",
      "https://github.com/SyunChann/Web_Project",
    ],
  };
}

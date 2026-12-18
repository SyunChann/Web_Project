import type { Metadata } from "next";
type Params = Record<string, string | string[] | undefined>;
const single = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
export function restaurantScope(value: string | string[] | undefined): "domestic" | "overseas" {
  return single(value) === "overseas" ? "overseas" : "domestic";
}
export function restaurantListMetadata(params: Params): Metadata {
  const overseas = restaurantScope(params.scope) === "overseas";
  const rawPage = Number(params.page);
  const page = Number.isSafeInteger(rawPage) && rawPage > 1 ? Math.min(rawPage, 10000) : 1;
  const query = new URLSearchParams();
  if (overseas) query.set("scope", "overseas");
  if (page > 1) query.set("page", String(page));
  const canonical = "/restaurants/items" + (query.size ? "?" + query.toString() : "");
  const name = overseas ? "해외 맛집 기록" : "국내 맛집 기록";
  return {
    title: name + (page > 1 ? " · " + page + "페이지" : "") + " | 취향 보관소",
    description: overseas ? "해외에서 다녀온 맛집의 리뷰와 별점, 방문 기록을 확인하세요." : "국내 맛집의 리뷰와 별점, 방문 기록을 확인하세요.",
    alternates: { canonical },
  };
}

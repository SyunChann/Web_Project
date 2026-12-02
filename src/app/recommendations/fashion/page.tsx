import type { Metadata } from "next";
import { ShoppingUnavailable } from "@/components/ShoppingUnavailable";

export const metadata: Metadata = {
  title: "쇼핑 추천 이용 안내 | 취향 보관소",
  description: "쇼핑 추천 서비스의 이용 중단 안내입니다. 직접 남긴 상품 리뷰는 계속 볼 수 있습니다.",
  robots: { index: false, follow: true },
};

export default function FashionRecommendationsPage() {
  return <ShoppingUnavailable />;
}

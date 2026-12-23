import Link from "next/link";
import { deleteReview } from "@/app/actions/reviews";
import { deleteWatchlistItem } from "@/app/actions/watchlist";
import { deleteMerchandiseReview } from "@/app/actions/merchandise";
import { deleteRestaurantReview } from "@/app/actions/restaurants";
import { deleteTravel } from "@/app/actions/travel";
import { DeleteContentButton } from "@/components/common/DeleteContentButton";

const actions = {
  reviews: { remove: deleteReview, label: "콘텐츠 리뷰" },
  watchlist: { remove: deleteWatchlistItem, label: "기대작" },
  merchandise: { remove: deleteMerchandiseReview, label: "상품 리뷰" },
  restaurants: { remove: deleteRestaurantReview, label: "맛집 리뷰" },
  travel: { remove: deleteTravel, label: "여행 기록" },
};

export function ContentManagementActions({ allowed, kind, id, title, isOverseas = false }: {
  allowed: boolean; kind: keyof typeof actions; id: string; title: string; isOverseas?: boolean;
}) {
  if (!allowed) return null;
  const action = actions[kind];
  return <div className="flex flex-wrap items-center gap-2" aria-label={title + " 관리"}>
    <Link href={"/" + kind + "/" + encodeURIComponent(id) + "/edit"} className="inline-flex min-h-11 items-center rounded-md border border-[var(--line)] bg-white px-4 py-2 text-sm font-bold text-[var(--foreground)]">수정</Link>
    <form action={action.remove.bind(null, id)}>
      <DeleteContentButton title={title} contentLabel={action.label} variant={kind} isOverseas={isOverseas} />
    </form>
  </div>;
}

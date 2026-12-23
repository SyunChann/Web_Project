import { ContentManagementActions } from "@/components/common/ContentManagementActions";
import { canManageContent } from "@/lib/contentPermissions";
import { getSupabaseServerSession } from "@/lib/supabase/session";
import type { Metadata } from "next";
import { formatTravelPeriod } from "@/lib/travelDates";
import { contentRating, isReferenceContent } from "@/lib/referenceContent";
import { AuthorBadge } from "@/components/AuthorBadge";
import { MobileFilterDetails } from "@/components/MobileFilterDetails";
import { Search, Star, X } from "lucide-react";
import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { ThumbnailImage } from "@/components/ThumbnailImage";
import Pagination from "@/components/Pagination";
import {
  categoryLabel,
  categoryTheme,
  getTravelPostsPage,
  type Travel,
  type ReviewSort,
} from "@/data/travel";

export const metadata: Metadata = {
  title: "여행 기록 | 취향 보관소",
  description: "국내외 여행 리뷰와 방문 장소, 동선 기록을 한곳에서 확인하세요.",
  alternates: { canonical: "/travel/items" },
};

type TravelsPageProps = {
  searchParams?: Promise<{
    q?: string | string[];
    sort?: string | string[];
    category?: string | string[];
    scope?: string | string[];
    page?: string | string[];
  }>;
};

type TravelListSort = ReviewSort | "travel-desc";
type ReviewCategory = Travel["category"];
type ReviewCategoryFilter = ReviewCategory | "all";

const sortOptions: { value: TravelListSort; label: string }[] = [
  { value: "travel-desc", label: "여행일 최신순" },
  {
    value: "created-desc",
    label: "작성일 최신순",
  },
  {
    value: "rating-desc",
    label: "별점 높은순",
  },
];

const categoryOptions: { value: ReviewCategoryFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "korea", label: "한국" },
  { value: "japan", label: "일본" },
  { value: "china", label: "중국" },
  { value: "other", label: "기타" },
];

export default async function TravelsPage({
  searchParams,
}: TravelsPageProps) {
  const params = await searchParams;
  const { user } = await getSupabaseServerSession();
  const activeQuery = parseSearchValue(params?.q);
  const activeSort = parseSort(params?.sort);
  const activeScope = parseScope(params?.scope);
  const isOverseas = true;
  const activeCategory = "all";
  const accentText = "text-[#4d7c0f]";
  const accentBorder = "border-[#65a30d]";
  const focusBorder = "focus:border-[#65a30d]";
  const accentBg = "bg-[#65a30d]";
  const accentHoverBg = "hover:bg-[#4d7c0f]";
  const softActive = "border-[#65a30d] bg-[#f7fee7] text-[#3f6212]";
  const softHover = "hover:border-[#65a30d] hover:text-[#4d7c0f]";
  const badgeClass = "bg-[#f7fee7] text-[#3f6212]";
  const result = await getTravelPostsPage({ query: activeQuery, scope: activeScope, category: activeCategory, sort: activeSort, page: Number(params?.page) });
  const isFiltered = Boolean(activeQuery) || activeCategory !== "all";
  const { items: paginatedTravelPosts, count, page: currentPage } = result;

  return (
    <main className="min-h-screen px-4 py-5 sm:px-10 sm:py-8">
      <section className="mx-auto w-full max-w-6xl">
        <AppNav active="travel" />

        <header className="py-4 sm:py-10">
          <p className={`text-sm font-semibold ${accentText}`}>
            {isOverseas ? "Overseas Travel" : "Travel"}
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:mt-3 sm:text-4xl">
            {isOverseas ? "여행리뷰 목록" : "전체 여행리뷰"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 sm:mt-4 sm:text-base sm:leading-7 text-[#52616b]">
            {isOverseas
              ? "지도에 등록된 여행리뷰를 목록으로 확인합니다."
              : "여행의 기록을 한곳에서 확인할 수 있습니다."}
          </p>
        </header>

        <section className="mb-4 rounded-lg border border-[#ddd6cc] bg-white p-3 shadow-sm sm:mb-8 sm:p-4">
          <form
            action="/travel/items"
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 md:grid-cols-[1fr_auto_auto] md:items-center"
          >
            {isOverseas ? (
              <input type="hidden" name="scope" value="overseas" />
            ) : null}
            {activeCategory !== "all" ? (
              <input type="hidden" name="category" value={activeCategory} />
            ) : null}
            {activeSort !== "travel-desc" ? (
              <input type="hidden" name="sort" value={activeSort} />
            ) : null}
            <label className="relative block">
              <Search
                size={18}
                className="absolute top-1/2 left-3 -translate-y-1/2 text-[#8a95a1]"
              />
              <input
                name="q"
                type="search"
                defaultValue={activeQuery}
                placeholder="제목, 상호명, 요약 검색"
                className={`h-11 w-full rounded-md border border-[#d8cfc2] bg-[#fbfaf7] pr-3 pl-10 text-sm font-semibold outline-none transition placeholder:text-[#8a95a1] ${focusBorder} focus:bg-white`}
              />
            </label>
            <button
              type="submit"
              className={`inline-flex min-h-[44px] items-center justify-center rounded-md px-4 text-sm font-bold text-white shadow-sm transition ${accentBg} ${accentHoverBg}`}
            >
              검색
            </button>
            {isFiltered ? (
              <Link
                href={buildReviewsHref({
                  query: "",
                  category: "all",
                  sort: activeSort,
                  scope: activeScope,
                })}
                className={`col-span-2 inline-flex min-h-[44px] items-center justify-center gap-2 md:col-span-1 rounded-md border border-[#d8cfc2] bg-white px-4 text-sm font-bold text-[#52616b] shadow-sm transition ${softHover}`}
              >
                <X size={16} />
                초기화
              </Link>
            ) : null}
          </form>

          <MobileFilterDetails active={isFiltered || activeSort !== "travel-desc"}>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              {!isOverseas ? (
                <div className="flex flex-wrap gap-2">
                  {categoryOptions.map((option) => {
                    const isActive = option.value === activeCategory;

                    return (
                      <Link
                        key={option.value}
                        href={buildReviewsHref({
                          query: activeQuery,
                          category: option.value,
                          sort: activeSort,
                          scope: activeScope,
                        })}
                        className={`rounded-md border px-3 py-2 text-sm font-bold transition ${
                          isActive
                            ? softActive
                            : `border-[#d8cfc2] bg-white text-[#52616b] ${softHover}`
                        }`}
                      >
                        {option.label}
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="text-sm font-semibold text-[#6b7280]">
                  여행리뷰는 Google Maps 장소 기준으로 정리됩니다.
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {sortOptions.map((option) => {
                  const isActive = option.value === activeSort;

                  return (
                    <Link
                      key={option.value}
                      href={buildReviewsHref({
                        query: activeQuery,
                        category: activeCategory,
                        sort: option.value,
                        scope: activeScope,
                      })}
                      className={`rounded-md border px-4 py-2 text-sm font-bold shadow-sm transition ${
                        isActive
                          ? `${accentBorder} ${accentBg} text-white`
                          : `border-[#d8cfc2] bg-white text-[#52616b] ${softHover}`
                      }`}
                    >
                      {option.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </MobileFilterDetails>

          <p className="mt-2 sm:mt-4 text-sm font-semibold text-[#6b7280]">
            {isFiltered
              ? `검색 결과 ${count}개`
              : `전체 ${count}개`}
          </p>
        </section>

        {result.error ? <p role="status" className="rounded-lg bg-white p-6">{result.error}</p> : paginatedTravelPosts.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-3">
            {paginatedTravelPosts.map(({ travel: review, placeCount, travelStart, travelEnd }, index) => {
              const theme = categoryTheme(review.category);
              const isAboveFoldImage = index < 3;
              const isFirstImage = index === 0;
              const title = isOverseas ? review.tripTitle ?? review.storeName : review.title;

              return (
                <article
                  key={review.id}
                  data-travel-start={travelStart ?? ""}
                  data-travel-end={travelEnd ?? ""}
                  className="overflow-hidden rounded-lg border border-[#ddd6cc] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <Link className="block" href={`/travel/${review.id}`}>
                  <ThumbnailImage sizes="(max-width: 767px) calc(100vw - 34px), (max-width: 1150px) calc((100vw - 269px) / 3), (max-width: 1440px) calc((100vw - 314px) / 3), 375px"
                    src={review.thumbnail}
                    alt={review.thumbnailAlt}
                    title={title}
                    label={isOverseas ? "해외여행" : categoryLabel(review.category)}
                    loading={isAboveFoldImage ? "eager" : "lazy"}
                    fetchPriority={isFirstImage ? "high" : "auto"}
                  />
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`rounded-md px-3 py-1 text-xs font-bold ${isOverseas ? badgeClass : theme.badge}`}
                      >
                        {isOverseas ? `여행 장소 ${placeCount}곳` : categoryLabel(review.category)}
                      </span>
                      <span className="flex items-center gap-1 text-sm font-bold">
                        {!isReferenceContent(review) && <Star size={15} fill="#f2b84b" color="#f2b84b" />}
                        {contentRating(review)}
                      </span>
                    </div>
                    <h2 className="mt-5 text-xl font-bold">{title}</h2>
                    <p className="mt-2 text-sm font-semibold text-[var(--foreground)]" data-travel-period>{travelStart || travelEnd ? "여행일 · " : ""}{formatTravelPeriod(travelStart, travelEnd)}</p>
                    {review.address ? (
                      <p className="mt-2 line-clamp-1 text-sm text-[#6b7280]">
                        {review.address}
                      </p>
                    ) : null}
                    <p className="mt-4 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-[#3f4a54]">
                      {review.summary}
                    </p>
                    <p className="mt-4 text-xs font-semibold text-[#7a8490]">
                      {review.authorName ? (
                        <>
                          <span className="text-[#6d470c]">작성자:</span>{" "}
                          <AuthorBadge name={review.authorName} authorId={review.authorId}/>
                          <span className="mx-2 text-[#d4c9bb]">·</span>
                        </>
                      ) : null}
                      <span className="text-[#9b4a43]">작성일:</span>{" "}
                      {formatFullDate(review.createdAt)}
                    </p>
                  </div>
                </Link>
                  {canManageContent(user, review.authorId) ? <div className="border-t border-[var(--line)] p-3"><ContentManagementActions allowed kind="travel" id={review.id} title={review.title} /></div> : null}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#cfc5b8] bg-white p-8 text-center shadow-sm">
            <h2 className="text-xl font-bold">아직 리뷰가 없습니다</h2>
            <p className="mt-3 leading-7 text-[#52616b]">
              새 리뷰를 작성하면 이곳에 표시됩니다.
            </p>
          </div>
        )}
        <div className="mt-10"><Pagination currentPage={currentPage} totalPages={Math.ceil(count / 9)} theme="green" getHref={(page) => buildReviewsHref({ query: activeQuery, category: activeCategory, sort: activeSort, scope: activeScope, page })} /></div>
      </section>
    </main>
  );
}

function parseSort(value: string | string[] | undefined): TravelListSort {
  const sortValue = Array.isArray(value) ? value[0] : value;

  if (sortValue === "rating-desc" || sortValue === "created-desc") {
    return sortValue;
  }

  return "travel-desc";
}

function parseScope(value: string | string[] | undefined): Travel["scope"] {
  const scopeValue = Array.isArray(value) ? value[0] : value;

  return scopeValue === "domestic" ? "domestic" : "overseas";
}

function parseSearchValue(value: string | string[] | undefined) {
  const searchValue = Array.isArray(value) ? value[0] : value;

  return searchValue?.trim() ?? "";
}

function buildReviewsHref({
  query,
  category,
  sort,
  scope,
  page = 1,
}: {
  query: string;
  category: ReviewCategoryFilter;
  sort: TravelListSort;
  scope: Travel["scope"];
  page?: number;
}) {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  const trimmedQuery = query.trim();

  if (trimmedQuery) {
    params.set("q", trimmedQuery);
  }

  if (category !== "all") {
    params.set("category", category);
  }

  if (sort !== "travel-desc") {
    params.set("sort", sort);
  }

  if (scope === "overseas") {
    params.set("scope", "overseas");
  }

  const queryString = params.toString();

  return queryString ? `/travel/items?${queryString}` : "/travel/items";
}

function formatFullDate(value: string) {
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }

  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

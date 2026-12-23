import { ContentManagementActions } from "@/components/common/ContentManagementActions";
import { getContentNeighbors, getStaticContentIds, type MerchandiseNeighbor } from "@/data/contentNeighbors";
import { isReferenceContent } from "@/lib/referenceContent";
import { ReferenceContentPage } from "@/components/ReferenceContentPage";
import { AuthorBadge } from "@/components/AuthorBadge";
import { ArrowLeft, ArrowRight, Calendar, Pencil, Star } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { postMetadata, searchTitle } from "@/lib/postMetadata";
import { deleteMerchandiseReview } from "@/app/actions/merchandise";
import { AppNav } from "@/components/AppNav";
import { ListBackLink } from "@/components/ListBackLink";
import { DeleteMerchandiseReviewButton } from "@/components/merchandise/DeleteMerchandiseReviewButton";
import { ThumbnailImage } from "@/components/ThumbnailImage";
import {
  getMerchandiseReview,
  categoryLabel,
  categoryTheme,
} from "@/data/merchandise";
import { canManageContent } from "@/lib/contentPermissions";
import { merchandiseAffiliateLinks } from "@/lib/affiliateLinks";
import { getSupabaseServerSession } from "@/lib/supabase/session";

type ReviewDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function generateStaticParams() { return getStaticContentIds("merchandise_reviews"); }

export async function generateMetadata({ params }: ReviewDetailPageProps) {
  const { id } = await params;
  const review = await getMerchandiseReview(id);

  return postMetadata({ title: review ? searchTitle(review.title, [review.category === "other" ? "" : categoryLabel(review.category), "상품 리뷰"]) : "상품 리뷰 없음", description: review?.summary, path: `/merchandise/${id}`, image: review?.thumbnail, imageAlt: review?.thumbnailAlt });
}

export default async function MerchandiseReviewDetailPage({
  params,
}: ReviewDetailPageProps) {
  const { id } = await params;
  const review = await getMerchandiseReview(id);

  if (!review) {
    notFound();
  }

  const { user } = await getSupabaseServerSession();
  if (isReferenceContent(review)) return <ReferenceContentPage management={<ContentManagementActions allowed={canManageContent(user, review.authorId)} kind="merchandise" id={review.id} title={review.title} />} title={review.title} summary={review.summary} body={review.review} thumbnail={review.thumbnail} backHref="/merchandise" backLabel="상품 리뷰" updatedAt={review.updatedAt} affiliateLink={merchandiseAffiliateLinks[review.id]} />;
  const theme = categoryTheme(review.category);
  const deleteAction = deleteMerchandiseReview.bind(null, review.id);
  const canManageReview = canManageContent(user, review.authorId);

  const {previous:previousReview,next:nextReview}=await getContentNeighbors("merchandise",review.id);
  const affiliateLink = merchandiseAffiliateLinks[review.id];

  return (
    <main className="min-h-screen px-6 py-8 sm:px-10">
      <section className="mx-auto w-full max-w-6xl">
        <AppNav active="merchandise" />
        <article className="mx-auto mt-10 w-full max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ListBackLink
            href="/merchandise"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#be4b49]"
          >
            <ArrowLeft size={17} />
            리뷰 목록
          </ListBackLink>

          {canManageReview ? (
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/merchandise/${review.id}/edit`}
                className="inline-flex items-center gap-2 rounded-md border border-[#d8cfc2] bg-white px-4 py-2 text-sm font-bold text-[#52616b] shadow-sm transition hover:border-[#be4b49] hover:text-[#be4b49]"
              >
                <Pencil size={16} />
                수정
              </Link>
              <form action={deleteAction}>
                <DeleteMerchandiseReviewButton title={review.title} />
              </form>
            </div>
          ) : null}
        </div>

        <header
          className={`mt-8 overflow-hidden rounded-lg border border-l-4 border-[#ddd6cc] ${theme.border} bg-white shadow-sm`}
        >
          <ThumbnailImage sizes="(max-width: 767px) calc(100vw - 34px), 768px"
            src={review.thumbnail}
            alt={review.thumbnailAlt}
            title={review.title}
            label={categoryLabel(review.category)}
            loading="eager"
            fetchPriority="high"
          />
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`rounded-md px-3 py-1 text-sm font-bold ${theme.badge}`}
              >
                {categoryLabel(review.category)}
              </span>
              {review.tags.map((tags) => (
                <span
                  key={tags}
                  className="rounded-md bg-[#f3e6d8] px-3 py-1 text-sm font-semibold text-[#8a3b2f]"
                >
                  {tags}
                </span>
              ))}
            </div>

            <h1 className="mt-6 text-3xl font-bold leading-tight sm:text-4xl">
              {review.title}
            </h1>
            {affiliateLink ? (
              <p className="mt-3 w-fit rounded-md border border-[#ddd6cc] bg-[#f8f4ee] px-3 py-2 text-sm font-semibold leading-6 text-[#40362f]">
                이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold text-[#52616b]">
              <span className="flex items-center gap-2">
                <Star size={17} fill="#f2b84b" color="#f2b84b" />
                <span className="text-[#6d470c]">별점</span>
                {isReferenceContent(review) ? "정보" : review.rating} / 5
              </span>
              <span className="flex items-center gap-2">
                <Calendar size={17} />
                <span className="text-[#4f5fb8]">구매일</span>
                {formatFullDate(review.purchasedAt)}
              </span>
              <span className="flex items-center gap-2">
                <Calendar size={17} />
                <span className="text-[#a33f3c]">작성일</span>
                {formatFullDate(review.createdAt)}
              </span>
              {review.authorName ? (
                <span>
                  <span className="text-[#6d470c]">작성자:</span>{" "}
                  <AuthorBadge name={review.authorName} authorId={review.authorId}/>
                </span>
              ) : null}
            </div>

            <p className="mt-6 whitespace-pre-wrap text-lg leading-8 text-[#3f4a54]">
              {review.summary}
            </p>
          </div>
          {review.productId && review.productName && review.currentLowestPrice ? (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#ddd6cc] bg-[#fbfaf7] p-5 shadow-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="shrink-0 rounded-md bg-[#9249be] px-2.5 py-1.5 text-xs font-bold tracking-wide text-white">
                    네이버 쇼핑
                  </span>
                  <p className="truncate font-bold text-[#17202a]">
                    {review.productName}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="mr-2 text-xs font-bold text-[#7a6f63]">현재 최저가</span>
                  <span className="text-xl font-black text-[#9249be]">
                    {Number(review.currentLowestPrice).toLocaleString()}원
                  </span>
                </div>
              </div>
            ) : null}
        </header>

        <section className="mt-8 rounded-lg border border-[#ddd6cc] bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold">리뷰</h2>
          <p className="mt-4 whitespace-pre-wrap leading-8 text-[#3f4a54]">
            {review.review}
          </p>
        </section>
        {affiliateLink ? (
          <section className="mt-8 rounded-lg border border-[#ddd6cc] bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold">{affiliateLink.label}</h2>
            {affiliateLink.iframe ? (
              <iframe
                src={affiliateLink.iframe.src}
                width={affiliateLink.iframe.width}
                height={affiliateLink.iframe.height}
                frameBorder="0"
                scrolling="no"
                referrerPolicy="unsafe-url"
                title={affiliateLink.label}
                className="mt-4"
              />
            ) : null}
            <div className="mt-4">
              <a
                href={affiliateLink.url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex items-center gap-2 rounded-md bg-[#be4b49] px-5 py-3 font-bold text-white shadow-sm transition hover:bg-[#a33f3c]"
              >
                쿠팡에서 보기
                <ArrowRight size={17} />
              </a>
            </div>
          </section>
        ) : null}
        {previousReview || nextReview ? (
          <nav
            aria-label="리뷰 이전 다음 글"
            className="mt-8 grid gap-4 sm:grid-cols-2"
          >
            {previousReview ? (
              <ReviewAdjacentCard
                review={previousReview}
                label="이전 리뷰"
                direction="previous"
              />
            ) : (
              <div className="hidden sm:block" />
            )}
            {nextReview ? (
              <ReviewAdjacentCard
                review={nextReview}
                label="다음 리뷰"
                direction="next"
              />
            ) : null}
          </nav>
        ) : null}
        </article>
      </section>
    </main>
  );
}

function ReviewAdjacentCard({
  review,
  label,
  direction,
}: {
  review: MerchandiseNeighbor;
  label: string;
  direction: "previous" | "next";
}) {
  const theme = categoryTheme(review.category);
  const Icon = direction === "previous" ? ArrowLeft : ArrowRight;

  return (
    <Link
      href={`/merchandise/${review.id}`}
      className={`group grid grid-cols-[88px_1fr] overflow-hidden rounded-lg border border-l-4 border-[#ddd6cc] ${theme.border} bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md`}
    >
      <ThumbnailImage sizes="88px"
        src={review.thumbnail}
        alt={review.thumbnailAlt}
        title={review.title}
        label={categoryLabel(review.category)}
        className="h-full min-h-28 w-full object-cover"
        fallbackClassName="h-full min-h-28 w-full"
        loading="lazy"
      />
      <div className="min-w-0 p-4">
        <p className="flex items-center gap-2 text-xs font-bold text-[#be4b49]">
          {direction === "previous" ? <Icon size={14} /> : null}
          {label}
          {direction === "next" ? <Icon size={14} /> : null}
        </p>
        <h2 className="mt-2 line-clamp-2 font-bold leading-6 transition group-hover:text-[#be4b49]">
          {review.title}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#6b7280]">
          <span>{formatDate(review.createdAt)}</span>
          <span className="flex items-center gap-1">
            <Star size={13} fill="#f2b84b" color="#f2b84b" />
            {isReferenceContent(review) ? "정보" : review.rating}
          </span>
        </div>
      </div>
    </Link>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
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

import { ContentManagementActions } from "@/components/common/ContentManagementActions";
import { getStaticContentIds } from "@/data/contentNeighbors";
import { isReferenceContent } from "@/lib/referenceContent";
import { ReferenceContentPage } from "@/components/ReferenceContentPage";
import { AuthorBadge } from "@/components/AuthorBadge";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  ExternalLink,
  MapPin,
  MapPinned,
  Pencil,
  Star,
  Plane,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { postMetadata, searchTitle } from "@/lib/postMetadata";
import { deleteTravel } from "@/app/actions/travel";
import { AppNav } from "@/components/AppNav";
import { ListBackLink } from "@/components/ListBackLink";
import { DeleteReviewButton } from "@/components/travel/DeleteTravelButtom";
import { ThumbnailImage } from "@/components/ThumbnailImage";
import { categoryLabel, getTravel, getTravelGroup, sortTravelStops } from "@/data/travel";
import { canManageContent } from "@/lib/contentPermissions";
import { getSupabaseServerSession } from "@/lib/supabase/session";
import { getAirportCode } from "@/lib/airports";

type TravelDetailPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateStaticParams() { return getStaticContentIds("travel"); }

export async function generateMetadata({ params }: TravelDetailPageProps) {
  const { id } = await params;
  const item = await getTravel(id);

  return postMetadata({ title: item ? searchTitle(item.tripTitle ?? item.title, [item.category === "other" ? "" : categoryLabel(item.category), "여행", "후기"]) : "여행 기록 없음", description: item?.summary, path: `/travel/${id}`, image: item?.thumbnail, imageAlt: item?.thumbnailAlt });
}

export default async function TravelDetailPage({ params }: TravelDetailPageProps) {
  const { id } = await params;
  const item = await getTravel(id);

  if (!item) notFound();

  const { user } = await getSupabaseServerSession();
  if (isReferenceContent(item)) return <ReferenceContentPage management={<ContentManagementActions allowed={canManageContent(user, item.authorId)} kind="travel" id={item.id} title={item.title} />} title={item.title} summary={item.summary} body={item.review} thumbnail={item.thumbnail} backHref="/travel/items" backLabel="여행 목록" updatedAt={item.updatedAt} address={item.address} mapUrl={item.mapUrl} />;
  const canManageTravel = canManageContent(user, item.authorId);
  const deleteAction = deleteTravel.bind(null, item.id);
  const legacyTravelItems = item.scope !== "overseas" || item.itinerary.length || !item.tripTitle ? [] : await getTravelGroup(item.tripTitle,item.authorId ?? null,item.createdAt.slice(0,10));
  const stops = item.itinerary.length
    ? item.itinerary
    : legacyTravelItems.length
      ? sortTravelStops(legacyTravelItems)
      : [{
          storeName: item.storeName,
          address: item.address,
          mapUrl: item.mapUrl,
          visitedAt: item.visitedAt,
          visitedTime: item.visitedTime,
        }];
  const title = item.tripTitle ?? item.title;

  function getSkyscannerDate(addDays = 0) {
  const date = new Date(); 
  date.setDate(date.getDate() + addDays);

  // YYMMDD 형태로 조립
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");

  return `${yy}${mm}${dd}`;
}

  const destinationCode = getAirportCode(item.city);
  let skyscannerUrl = "https://www.skyscanner.co.kr/";
  
  if (destinationCode) {
      const outboundDate = getSkyscannerDate(1);//현시간 + 1
      const inboundDate = getSkyscannerDate(3); //출발날짜 +1 +2(2박3일)
      skyscannerUrl = `https://www.skyscanner.co.kr/transport/flights/sela/${destinationCode}/${outboundDate}/${inboundDate}/?adultsv2=1&cabinclass=economy&rtn=1&preferdirects=false`;
    }
  return (
    <main className="min-h-screen px-4 py-5 sm:px-10 sm:py-8">
      <section className="mx-auto w-full max-w-6xl">
        <AppNav active="travel" />

        <article className="mx-auto mt-7 w-full max-w-3xl sm:mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ListBackLink href="/travel/items" className="inline-flex items-center gap-2 text-sm font-bold text-[#4d7c0f] hover:text-[#3f6212]">
              <ArrowLeft size={17} />
              여행리뷰 목록
            </ListBackLink>
            {canManageTravel ? (
              <div className="flex flex-wrap gap-2">
                <Link href={`/travel/${item.id}/map`} className="inline-flex items-center gap-2 rounded-md border border-[#d9efb9] bg-[#f7fee7] px-4 py-2 text-sm font-bold text-[#4d7c0f] shadow-sm transition hover:border-[#65a30d]">
                  <MapPinned size={16} />
                  동선 지도
                </Link>
                <a 
                  href={skyscannerUrl} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border border-[#bae6fd] bg-[#f0f9ff] px-4 py-2 text-sm font-bold text-[#0369a1] shadow-sm transition hover:border-[#0284c7]">
                  <Plane size={16} />
                  항공권 검색
                </a>
                <Link href={`/travel/${item.id}/edit`} className="inline-flex items-center gap-2 rounded-md border border-[#d8cfc2] bg-white px-4 py-2 text-sm font-bold text-[#52616b] shadow-sm transition hover:border-[#65a30d] hover:text-[#4d7c0f]">
                  <Pencil size={16} />
                  수정
                </Link>
                <form action={deleteAction}>
                  <DeleteReviewButton title={title} />
                </form>
              </div>
            ) : null}
          </div>

          {!canManageTravel ? (
            <div className="mt-4 flex gap-2">
              <Link href={`/travel/${item.id}/map`} className="inline-flex items-center gap-2 rounded-md border border-[#d9efb9] bg-[#f7fee7] px-4 py-2 text-sm font-bold text-[#4d7c0f] shadow-sm transition hover:border-[#65a30d]">
                <MapPinned size={16} />
                동선 지도
              </Link>
              <a 
                href={skyscannerUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#bae6fd] bg-[#f0f9ff] px-4 py-2 text-sm font-bold text-[#0369a1] shadow-sm transition hover:border-[#0284c7]">
                <Plane size={16} />
                항공권 검색
              </a>
            </div>
            ) : null}

          <header className="mt-8 overflow-hidden rounded-lg border border-[#ddd6cc] bg-white shadow-sm">
            <ThumbnailImage sizes="(max-width: 767px) calc(100vw - 34px), 768px" src={item.thumbnail} alt={item.thumbnailAlt} title={title} label="해외여행" loading="eager" fetchPriority="high" />
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-md bg-[#f7fee7] px-3 py-1 text-sm font-bold text-[#4d7c0f]">여행 장소 {stops.length}곳</span>
                <span className="inline-flex items-center gap-1 text-sm font-black text-[#17202a]"><Star size={16} fill="#f2b84b" color="#f2b84b" />{isReferenceContent(item) ? "정보" : item.rating}</span>
              </div>
              <h1 className="mt-5 text-3xl font-black leading-tight text-[#17202a] sm:text-4xl">{title}</h1>
              <p className="mt-4 whitespace-pre-wrap text-base leading-8 text-[#52616b]">{item.summary}</p>
              {item.authorName ? <p className="mt-5 text-sm font-bold text-[#64748b]">작성자: <AuthorBadge name={item.authorName} authorId={item.authorId}/></p> : null}
            </div>
          </header>

          <section className="mt-8 rounded-lg border border-[#d9efb9] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-2 text-[#4d7c0f]"><MapPin size={18} /><h2 className="text-xl font-black text-[#17202a]">여행 동선</h2></div>
            <ol className="mt-6 grid gap-3 border-l-2 border-[#d9efb9] pl-5">
              {stops.map((stop, index) => (
                <li key={`${stop.storeName}-${index}`} className="relative rounded-md border border-[#e5e7eb] bg-[#fbfaf7] p-4">
                  <span className="absolute -left-[1.65rem] top-5 h-3 w-3 rounded-full border-2 border-white bg-[#65a30d]" />
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h3 className="font-bold text-[#17202a]">{stop.storeName}</h3>{stop.address ? <p className="mt-1 text-sm leading-6 text-[#64748b]">{stop.address}</p> : null}</div>
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-[#4d7c0f]"><CalendarDays size={15} />{formatDate(stop.visitedAt)} <Clock3 size={15} className="ml-1" />{stop.visitedTime?.slice(0, 5) ?? "시간 미정"}</span>
                  </div>
                  {stop.mapUrl ? <a href={stop.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#4d7c0f] hover:text-[#3f6212]">Google Maps <ExternalLink size={13} /></a> : null}
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-8 rounded-lg border border-[#ddd6cc] bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-sm font-bold uppercase text-[#4d7c0f]">Travel Review</h2>
            <p className="mt-4 whitespace-pre-wrap text-base leading-8 text-[#3f4a54] sm:text-lg">{item.review}</p>
          </section>
        </article>
      </section>
    </main>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" }).format(new Date(`${value}T00:00:00`));
}

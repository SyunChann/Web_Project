"use client";
import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { gameDealPath, usd, type GameDeal } from "@/lib/gameDeals";
import { filterGameDeals, mergeGameDeals, GAME_DEALS_PAGE_SIZE } from "@/lib/gameDealBrowse";
import { loadMoreGameDeals } from "@/app/actions/gameDeals";
import { GameArtwork } from "./DiscoveryCommon";
import styles from "./Discovery.module.css";

export function GameDealsList({ deals: initialDeals, nextPage: initialNextPage }: { deals: GameDeal[]; nextPage: number | null }) {
  const [deals,setDeals] = useState(initialDeals), [nextPage,setNextPage] = useState(initialNextPage);
  const [query,setQuery] = useState(""), [minimum,setMinimum] = useState("0"), [maximum,setMaximum] = useState("all");
  const [review,setReview] = useState("0"), [sort,setSort] = useState("recommended");
  const [error,setError] = useState(""), [isPending,startTransition] = useTransition();
  const requestLock = useRef(false);
  const visible = useMemo(() => filterGameDeals(deals, { query, minimumDiscount: Number(minimum), maximumPrice: maximum === "all" ? null : Number(maximum), minimumReview: Number(review), sort }), [deals,query,minimum,maximum,review,sort]);
  const filtered = query.trim() !== "" || minimum !== "0" || maximum !== "all" || review !== "0" || sort !== "recommended";
  function resetFilters() {setQuery("");setMinimum("0");setMaximum("all");setReview("0");setSort("recommended");}
  function loadMore() {
    if (requestLock.current || nextPage === null) return;
    requestLock.current = true;
    setError("");
    startTransition(async () => {
      try {
        const result = await loadMoreGameDeals(nextPage);
        if (result.state !== "ready") { setError("추가 할인을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."); return; }
        setDeals(current => mergeGameDeals(current,result.data.deals));
        setNextPage(result.data.nextPage);
      } catch { setError("추가 할인을 불러오지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요."); }
      finally { requestLock.current = false; }
    });
  }
  return <>
    <div className={styles.dealFilters} role="search" aria-label="불러온 Steam 할인 검색 및 필터">
      <label className={styles.dealSearch}>게임명 검색<input type="search" value={query} maxLength={100} placeholder="불러온 할인에서 게임 찾기" onChange={event => setQuery(event.target.value)} /></label>
      <label>가격 · USD<select value={maximum} onChange={event => setMaximum(event.target.value)}><option value="all">전체 가격</option><option value="5">$5 이하</option><option value="10">$10 이하</option><option value="20">$20 이하</option><option value="50">$50 이하</option></select></label>
      <label>할인율<select value={minimum} onChange={event => setMinimum(event.target.value)}><option value="0">전체 할인</option><option value="25">25% 이상</option><option value="50">50% 이상</option><option value="75">75% 이상</option><option value="90">90% 이상</option></select></label>
      <label>Steam 긍정 평가<select value={review} onChange={event => setReview(event.target.value)}><option value="0">전체 평가</option><option value="75">75% 이상</option><option value="80">80% 이상</option><option value="90">90% 이상</option></select></label>
      <label>정렬<select value={sort} onChange={event => setSort(event.target.value)}><option value="recommended">CheapShark 추천순</option><option value="price">낮은 가격순</option><option value="discount">높은 할인율순</option><option value="review">높은 평가순</option></select></label>
      {filtered ? <button type="button" className={styles.resetFilters} onClick={resetFilters}>조건 초기화</button> : null}
    </div>
    <p className={styles.meta} role="status" aria-live="polite">불러온 {deals.length}개 중 {visible.length}개 표시 · USD</p>
    <p className={styles.small}>검색·필터·정렬은 불러온 할인에 적용됩니다. ‘더 보기’로 검색 범위를 늘릴 수 있습니다. 평가 조건은 평가 수가 있는 게임에만 적용합니다.</p>
    {visible.length ? <ul className={styles.grid} id="game-deal-results">{visible.map(deal => <li key={deal.id} className={styles.card}>
      <GameArtwork src={deal.thumbnail} title={deal.title} />
      <div className={styles.cardBody}><h2><Link href={gameDealPath(deal.id)} prefetch={false}>{deal.title}</Link></h2>
        <div className={styles.price}><span className={styles.discount}>−{deal.savings}%</span><strong>{usd(deal.salePrice)}</strong><del>{usd(deal.normalPrice)}</del></div>
        <p className={styles.small}>Steam · {deal.reviewPercent === null || !deal.reviewCount ? "평가 정보 없음" : `긍정 평가 ${deal.reviewPercent}% · ${deal.reviewCount.toLocaleString("ko-KR")}개`}</p>
        <Link href={gameDealPath(deal.id)} prefetch={false} className={styles.action}>할인 상세<ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div></li>)}</ul> : <div className={styles.empty} id="game-deal-results" role="status"><p>불러온 할인에 조건과 일치하는 게임이 없습니다.</p><p>{nextPage !== null ? "조건을 초기화하거나 더 보기로 다른 할인을 확인해 주세요." : "검색어나 가격·할인율·평가 조건을 바꿔 보세요."}</p></div>}
    <div className={styles.loadMoreArea}>
      {error ? <p role="alert" className={styles.loadMoreError}>{error}</p> : null}
      {nextPage !== null ? <button type="button" aria-controls="game-deal-results" className={styles.loadMoreButton} disabled={isPending} onClick={loadMore}>{isPending ? "할인 불러오는 중…" : error ? "다시 시도" : `할인 ${GAME_DEALS_PAGE_SIZE}개 더 보기`}</button> : <p className={styles.small}>현재 조회 범위의 할인을 모두 확인했습니다.</p>}
    </div>
  </>;
}

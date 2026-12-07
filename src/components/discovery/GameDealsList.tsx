"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { gameDealPath, usd, type GameDeal } from "@/lib/gameDeals";
import { GameArtwork } from "./DiscoveryCommon";
import styles from "./Discovery.module.css";

export function GameDealsList({ deals }: { deals: GameDeal[] }) {
  const [query, setQuery] = useState(""), [minimum, setMinimum] = useState("0"), [sort, setSort] = useState("recommended");
  const visible = useMemo(() => {
    const list = deals.filter(deal => deal.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) && deal.savings >= Number(minimum));
    return sort === "price" ? list.sort((a,b) => a.salePrice-b.salePrice) : sort === "discount" ? list.sort((a,b) => b.savings-a.savings) : list;
  }, [deals, query, minimum, sort]);
  return <>
    <div className={styles.toolbar}>
      <label className={styles.search}>현재 목록에서 게임 찾기<input type="search" value={query} maxLength={100} placeholder="게임 이름" onChange={event => setQuery(event.target.value)} /></label>
      <label>할인율<select value={minimum} onChange={event => setMinimum(event.target.value)}><option value="0">전체 할인</option><option value="50">50% 이상</option><option value="75">75% 이상</option></select></label>
      <label>정렬<select value={sort} onChange={event => setSort(event.target.value)}><option value="recommended">CheapShark 추천순</option><option value="price">낮은 가격순</option><option value="discount">높은 할인율순</option></select></label>
    </div>
    <p className={styles.meta} role="status">{deals.length}개 할인 중 {visible.length}개 표시 · USD</p>
    {visible.length ? <ul className={styles.grid}>{visible.map(deal => <li key={deal.id} className={styles.card}>
      <GameArtwork src={deal.thumbnail} title={deal.title} />
      <div className={styles.cardBody}><h2><Link href={gameDealPath(deal.id)} prefetch={false}>{deal.title}</Link></h2>
        <div className={styles.price}><span className={styles.discount}>−{deal.savings}%</span><strong>{usd(deal.salePrice)}</strong><del>{usd(deal.normalPrice)}</del></div>
        <p className={styles.small}>Steam · {deal.reviewPercent === null || !deal.reviewCount ? "평가 정보 없음" : `긍정 평가 ${deal.reviewPercent}% · ${deal.reviewCount.toLocaleString("ko-KR")}개`}</p>
        <Link href={gameDealPath(deal.id)} prefetch={false} className={styles.action}>할인 상세<ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div></li>)}</ul> : <p className={styles.empty}>현재 목록에 조건과 일치하는 게임이 없습니다. 검색어나 할인율을 바꿔 보세요.</p>}
  </>;
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGameDeal } from "@/data/discovery";
import { normalizeDealId, gameDealPurchaseUrl, usd } from "@/lib/gameDeals";
import { GameArtwork, checkedTime, DiscoveryError } from "@/components/discovery/DiscoveryCommon";
import styles from "@/components/discovery/Discovery.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "게임 할인 상세 | 취향 보관소", robots: { index: false, follow: true } };
export default async function GameDealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, valid = normalizeDealId(id);
  if (!valid) notFound();
  const result = await getGameDeal(valid);
  if (result.state !== "ready") return <main className={styles.page}><Link href="/game-deals" className={styles.action}>← 게임 할인 목록</Link><DiscoveryError kind="games" /><p className={styles.small}>판매가 종료된 할인일 수 있습니다. 목록에서 다른 할인을 확인해 주세요.</p></main>;
  const { deal, lowestPrice, lowestAt } = result.data, purchase = gameDealPurchaseUrl(deal.id);
  return <main className={styles.page}><Link href="/game-deals" className={styles.action}>← 게임 할인 목록</Link>
    <div className={styles.detail}><GameArtwork src={deal.thumbnail} title={deal.title} /><div><p className={styles.eyebrow}>STEAM · USD</p><h1>{deal.title}</h1>
      <div className={styles.price}>{deal.savings > 0 ? <span className={styles.discount}>−{deal.savings}%</span> : null}<strong>{usd(deal.salePrice)}</strong>{deal.normalPrice > deal.salePrice ? <del>{usd(deal.normalPrice)}</del> : null}</div>
      <p className={styles.small}>{deal.savings > 0 ? "조회 시점에 확인된 할인입니다." : "현재 조회 결과에서는 할인이 확인되지 않습니다."}</p>
      <p className={styles.small}>{deal.reviewPercent !== null && deal.reviewCount ? `Steam 긍정 평가 ${deal.reviewPercent}% · ${deal.reviewCount.toLocaleString("ko-KR")}개` : "Steam 평가 정보가 제공되지 않았습니다."}</p>
      {lowestPrice !== null ? <p className={styles.small}>CheapShark가 기록한 최저가 {usd(lowestPrice)}{lowestAt ? ` · ${checkedTime(lowestAt)} KST` : ""}<br />다른 판매처·과거 조건을 포함할 수 있으며 현재 구매 가격이 아닙니다.</p> : null}
      <div className={styles.actions}>{purchase ? <a href={purchase} target="_blank" rel="noopener noreferrer" className={styles.action}>판매처 확인 ↗</a> : null}{deal.steamAppId ? <a href={`https://store.steampowered.com/app/${deal.steamAppId}/?cc=kr`} target="_blank" rel="noopener noreferrer" className={styles.action}>한국 Steam 페이지 ↗</a> : null}</div>
    </div></div>
    <p className={styles.notice}><strong>USD 기준이며 한국 판매 가격과 다를 수 있습니다.</strong> 판매처에서 지역 제한·현재 가격·구매 조건을 최종 확인해 주세요.</p>
    <footer className={styles.source}>출처 <a href="https://www.cheapshark.com/" target="_blank" rel="noopener noreferrer">CheapShark</a> · 조회 {checkedTime(result.checkedAt)} KST{result.stale ? " · 이전 조회 자료" : ""}</footer>
  </main>;
}

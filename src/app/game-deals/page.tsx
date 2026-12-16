import type { Metadata } from "next";
import { Suspense } from "react";
import { getGameDealsPage, getSteamKrwSpecials } from "@/data/discovery";
import { krw, steamStoreUrl } from "@/lib/gameDeals";
import { GameDealsList } from "@/components/discovery/GameDealsList";
import { checkedTime, DiscoveryError, DiscoveryLoading, GameArtwork } from "@/components/discovery/DiscoveryCommon";
import styles from "@/components/discovery/Discovery.module.css";

export const metadata: Metadata = { title: "게임 할인 레이더 | 취향 보관소", description: "Steam 한국 원화 특별 할인과 CheapShark 달러 할인 목록을 함께 살펴보세요.", alternates: { canonical: "/game-deals" } };
export const dynamic = "force-dynamic";
export default function GameDealsPage() {
  return <main className={styles.page}><header className={styles.hero}><p className={styles.eyebrow}>GAME DEALS · STEAM</p><h1>게임 할인 레이더</h1><p className={styles.description}>할인 중인 PC 게임을 둘러보고, 마음에 드는 게임의 가격과 평가를 확인하세요.</p></header>
    <div className={styles.notice}><strong>위쪽 특별 할인은 한국 Steam 원화 가격입니다.</strong> 아래 전체 목록은 미국 달러(USD) 기준이라 국내 가격과 다를 수 있습니다. 결제 전 판매처에서 지역·가격·할인 종료 여부를 확인해 주세요.</div>
    <Suspense fallback={<DiscoveryLoading />}><SteamSpecials /></Suspense>
    <Suspense fallback={<DiscoveryLoading />}><Deals /></Suspense>
    <footer className={styles.source}>출처 <a href="https://store.steampowered.com/?cc=kr" target="_blank" rel="noopener noreferrer">Steam</a> 특별 할인 · <a href="https://www.cheapshark.com/" target="_blank" rel="noopener noreferrer">CheapShark</a> 전체 목록 60개씩 더 보기 · 약 15분 간격으로 다시 조회합니다. 역대 최저가는 상세 페이지에서 CheapShark 기록으로 확인하세요.</footer>
  </main>;
}
async function SteamSpecials() {
  const result = await getSteamKrwSpecials();
  if (result.state !== "ready" || !result.data.length) return null;
  return <section aria-label="Steam 한국 원화 특별 할인">
    <h2>Steam 한국 특별 할인</h2>
    <p className={styles.meta}>원화 가격 · 조회 {checkedTime(result.checkedAt)} KST{result.stale ? " · 갱신이 지연된 이전 조회" : ""}</p>
    <ul className={styles.grid}>{result.data.map(deal => { const url = steamStoreUrl(deal.appId); return <li key={deal.appId} className={styles.card}>
      <GameArtwork src={deal.thumbnail} title={deal.title} />
      <div className={styles.cardBody}><h2>{url ? <a href={url} target="_blank" rel="noopener noreferrer">{deal.title}</a> : deal.title}</h2>
        <div className={styles.price}><span className={styles.discount}>−{deal.savings}%</span><strong>{krw(deal.salePriceKrw)}</strong><del>{krw(deal.normalPriceKrw)}</del></div>
        <p className={styles.small}>한국 Steam{deal.discountEndsAt ? ` · ${checkedTime(deal.discountEndsAt)} KST까지 할인` : ""}</p>
        {url ? <a href={url} target="_blank" rel="noopener noreferrer" className={styles.action}>Steam에서 보기 ↗</a> : null}
      </div></li>; })}</ul>
  </section>;
}
async function Deals() {
  const result = await getGameDealsPage();
  return result.state === "ready" ? <><p className={styles.meta}>전체 할인 목록 (USD) · 조회 {checkedTime(result.checkedAt)} KST{result.stale ? " · 갱신이 지연된 이전 조회" : ""}</p><GameDealsList deals={result.data.deals} nextPage={result.data.nextPage} /></> : <DiscoveryError kind="games" />;
}

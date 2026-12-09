import type { Metadata } from "next";
import { Suspense } from "react";
import { getGameDealsPage } from "@/data/discovery";
import { GameDealsList } from "@/components/discovery/GameDealsList";
import { checkedTime, DiscoveryError, DiscoveryLoading } from "@/components/discovery/DiscoveryCommon";
import styles from "@/components/discovery/Discovery.module.css";

export const metadata: Metadata = { title: "게임 할인 레이더 | 취향 보관소", description: "Steam PC 게임의 할인 가격과 할인율을 CheapShark 정보로 살펴보세요. 가격은 미국 달러 기준입니다.", alternates: { canonical: "/game-deals" } };
export const dynamic = "force-dynamic";
export default function GameDealsPage() {
  return <main className={styles.page}><header className={styles.hero}><p className={styles.eyebrow}>GAME DEALS · STEAM</p><h1>게임 할인 레이더</h1><p className={styles.description}>할인 중인 PC 게임을 둘러보고, 마음에 드는 게임의 가격과 평가를 확인하세요.</p></header>
    <div className={styles.notice}><strong>모든 가격은 미국 달러(USD) 기준입니다.</strong> 국내 Steam 가격이나 구매 가능 여부와 다를 수 있습니다. 결제 전 판매처에서 지역·가격·할인 종료 여부를 확인해 주세요.</div>
    <Suspense fallback={<DiscoveryLoading />}><Deals /></Suspense>
    <footer className={styles.source}>출처 <a href="https://www.cheapshark.com/" target="_blank" rel="noopener noreferrer">CheapShark</a> · Steam 할인 60개씩 더 보기 · 약 15분 간격으로 다시 조회합니다. 판매처 이동은 CheapShark를 경유합니다.</footer>
  </main>;
}
async function Deals() {
  const result = await getGameDealsPage();
  return result.state === "ready" ? <><p className={styles.meta}>조회 {checkedTime(result.checkedAt)} KST{result.stale ? " · 갱신이 지연된 이전 조회" : ""}</p><GameDealsList deals={result.data.deals} nextPage={result.data.nextPage} /></> : <DiscoveryError kind="games" />;
}

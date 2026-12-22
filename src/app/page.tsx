import { Suspense } from "react";
import type { Metadata } from "next";
import { HomeCityWalk, HomeGameDeals, HomeJapanWeather, HomeDiscoveryLoading } from "@/components/home/HomeDiscovery";
import discoveryStyles from "@/components/discovery/Discovery.module.css";
import { HomeGoldbox } from "@/components/home/HomeGoldbox";
import { HomeConvenience } from "@/components/home/HomeConvenience";
import { getHomeDiscovery } from "@/data/homeDiscovery";
import { getHomeFeatured } from "@/data/homeFeatured";
import magazine from "@/components/home/HomeMagazine.module.css";
import { HomeRecentEntries } from "@/components/home/HomeRecentEntries";
import { HomeAirportInfo, HomeExchangeRates, HomeRatesSkeleton, HomeAirportSkeleton } from "@/components/home/HomeQuickInfo";
import { StatusToast } from "@/components/StatusToast";
import { getHomeFeed } from "@/data/homeFeed";
import { homeSearchTitle, siteDescription, siteShareDescription, siteName, websiteStructuredData } from "@/lib/siteIdentity";
import styles from "@/components/home/Home.module.css";

export const metadata: Metadata = {
  title: homeSearchTitle,
  description: siteDescription,
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "ko_KR", siteName, title: siteName, description: siteShareDescription, url: "/", images: [{ url: "/share/home-v5", width: 1200, height: 630, alt: "취향 보관소 — 취향 기록 · 게임 할인 · 일본 여행 정보" }] },
};

type HomeProps = { searchParams?: Promise<{ status?: string }> };

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const message = params?.status === "login" ? "로그인되었습니다." : params?.status === "logout" ? "로그아웃되었습니다." : "";
  return <main className="home-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteStructuredData()).replace(/</g, "\\u003c") }} />
    {message ? <StatusToast key={message} message={message} /> : null}
        <header className={styles.intro}><h1>좋아한 것들의 기록.</h1><p>보고, 맛보고, 다녀온 순간을 차곡차곡.</p></header>

        <div className={styles.content} id="home-records"><Suspense fallback={<HomeFeedSkeleton />}><RecentFeed /></Suspense></div>
        <section className={styles.homeSupport} aria-label="생활·여행 정보">
          <h2 className={styles.supportTitle}>여행 준비와 생활 정보</h2>
          <aside className={styles.utilityDock} aria-label="공항·환율 정보"><Suspense fallback={<HomeAirportSkeleton />}><HomeAirportInfo /></Suspense><Suspense fallback={<HomeRatesSkeleton />}><HomeExchangeRates /></Suspense></aside>
          <aside className={discoveryStyles.homeGrid} aria-label="게임 할인, 일본 날씨와 3D 도시 산책"><Suspense fallback={<HomeDiscoveryLoading />}><HomeGameDeals /></Suspense><Suspense fallback={<HomeDiscoveryLoading weather />}><HomeJapanWeather /></Suspense><HomeCityWalk /></aside>
        </section>
        <aside className={styles.homeAd} aria-label="광고"><HomeGoldbox /></aside>
        <footer className={styles.footer}><span>취향은 기록으로 남습니다.</span><span>콘텐츠 · 맛집 · 여행 · 술 · 요리</span></footer>
  </main>;
}
async function RecentFeed() {
  const [feed, featured, discovery] = await Promise.all([getHomeFeed(), getHomeFeatured(), getHomeDiscovery()]);
  const randomSeed = Math.random();
  return <HomeRecentEntries entries={feed.entries} featured={featured} discoveryEntries={discovery} randomSeed={randomSeed} partial={feed.partial} discoveries={<Suspense fallback={<section className={magazine.section} aria-label="주간 신상품 확인 중" aria-busy="true"><div className={magazine.skeleton} /></section>}><HomeConvenience /></Suspense>} />;
}
function HomeFeedSkeleton() {
  return <div className={magazine.magazine} aria-busy="true" aria-label="취향 기록 확인 중"><div className={magazine.skeleton} /><div className={magazine.skeletonCards}>{[0,1,2,3].map(index => <i key={index} />)}</div></div>;
}

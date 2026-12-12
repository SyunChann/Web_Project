import Link from "next/link";
import { Suspense } from "react";
import { ArrowUpRight, CloudSun, Gamepad2, Map } from "lucide-react";
import { getJapanObservation } from "@/data/japanObservation";
import { getGameDeals } from "@/data/discovery";
import { gameDealPath, usd } from "@/lib/gameDeals";
import { japanCities, temperature } from "@/lib/japanWeather";
import { cityWalkHref } from "@/lib/siteNavigation";
import styles from "@/components/discovery/Discovery.module.css";
export function HomeDiscoveryLoading({ weather = false }: { weather?: boolean }) {
  return <section className={styles.homeCard} aria-busy="true"><h2 className={styles.homeTitle}>{weather ? "일본 여행 날씨" : "게임 할인 레이더"}</h2><div className={styles.skeleton} aria-hidden="true"><i /><i /></div></section>;
}
export async function HomeGameDeals() {
  const result = await getGameDeals();
  return <section className={styles.homeCard} aria-labelledby="home-game-deals"><h2 id="home-game-deals"><Link href="/game-deals" prefetch={false} className={styles.homeTitle}><span><Gamepad2 size={16} aria-hidden="true" />게임 할인 레이더</span><ArrowUpRight size={14} aria-hidden="true" /></Link></h2>
    {result.state === "ready" && result.data.length ? <ul className={styles.homeList}>{result.data.slice(0,2).map(deal => <li key={deal.id}><Link href={gameDealPath(deal.id)} prefetch={false} className={styles.homeRow}><span>{deal.title}</span><span className={styles.homeValue}>−{deal.savings}% · {usd(deal.salePrice)}</span></Link></li>)}</ul> : <p className={styles.homeNote}>현재 할인 정보를 확인하지 못했습니다. 목록에서 다시 확인해 주세요.</p>}
    <p className={styles.homeNote}>CheapShark · Steam · USD 기준 · 한국 가격과 다를 수 있음</p></section>;
}
export function HomeJapanWeather() {
  const cities = japanCities.slice(0,3);
  return <section className={styles.homeCard} aria-labelledby="home-japan-weather"><h2 id="home-japan-weather"><Link href="/japan-weather" prefetch={false} className={styles.homeTitle}><span><CloudSun size={16} aria-hidden="true" />일본 여행 날씨</span><ArrowUpRight size={14} aria-hidden="true" /></Link></h2>
    <ul className={`${styles.homeList} ${styles.homeWeatherList}`}>{cities.map(city => <Suspense key={city.slug} fallback={<li><span className={styles.homeRow}><span>{city.name}</span><span className={styles.homeNote} role="status">확인 중</span></span></li>}><HomeWeatherCity city={city} /></Suspense>)}</ul><p className={styles.homeNote}>일본기상청 · 오늘 현재까지 관측 최저 / 최고(°C)</p></section>;
}
async function HomeWeatherCity({ city }: { city: typeof japanCities[number] }) {
  const observation = await getJapanObservation(city.slug);
  return <li><Link href={`/japan-weather/${city.slug}`} prefetch={false} className={styles.homeRow} title={observation ? `${observation.observedAt} 현재까지 관측 · ${city.name} 관측소` : "관측 자료 없음"}><span>{city.name}</span><span className={styles.homeValue}>{observation ? `${observation.low === null ? "자료 없음" : temperature(observation.low)} / ${observation.high === null ? "자료 없음" : temperature(observation.high)}` : "자료 없음"}{observation ? <small className={styles.homeObservedTime}>{observation.observedAt.slice(11,16)} 기준</small> : null}</span></Link></li>;
}

export function HomeCityWalk() {
  return (
    <a className={`${styles.homeCard} ${styles.cityWalk}`} href={cityWalkHref}>
      <h2 className={styles.homeTitle}>
        <span><Map size={16} aria-hidden="true" />3D 도시 산책</span>
        <ArrowUpRight size={14} aria-hidden="true" />
      </h2>
      <div className={styles.cityPreview} aria-hidden="true" />
      <div className={styles.cityCaption}>
        <strong>후쿠오카</strong>
        <span>하카타 · 텐진 · 모모치 · 후쿠오카공항</span>
      </div>
    </a>
  );
}

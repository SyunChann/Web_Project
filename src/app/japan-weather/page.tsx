import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { japanCities, weatherLabel } from "@/lib/japanWeather";
import { JapanObservationSection, JapanObservationLoading } from "@/components/discovery/JapanObservationSection";
import { getJapanWeather } from "@/data/discovery";
import { checkedTime, forecastDate, WeatherIcon } from "@/components/discovery/DiscoveryCommon";
import styles from "@/components/discovery/Discovery.module.css";

export const metadata: Metadata = { title: "일본 여행 날씨 | 취향 보관소", description: "도쿄·오사카·후쿠오카·삿포로·오키나와의 날씨 예보와 주간 기온·강수확률을 확인하세요.", alternates: { canonical: "/japan-weather" } };
export const dynamic = "force-dynamic";
export default function JapanWeatherPage() {
  return <main className={styles.page}><header className={styles.hero}><p className={styles.eyebrow}>JAPAN WEATHER · FORECAST</p><h1>일본 여행 날씨</h1><p className={styles.description}>가고 싶은 도시의 날씨를 먼저 살펴보세요. 도시를 선택하면 주간 예보를 볼 수 있습니다.</p></header>
    <p className={styles.notice}>일본기상청의 <strong>지역 예보와 관측 자료</strong>입니다. 오늘 기온은 현재까지의 관측 최저·최고이며 하루가 끝나기 전까지 달라질 수 있습니다. 기온은 대표 지점의 섭씨(°C) 기준이며 한국·일본 시차는 없습니다.</p>
    <div className={styles.cityGrid}>{japanCities.map(city => <CityCard key={city.slug} slug={city.slug} />)}</div>
    <footer className={styles.source}>출처 <a href="https://www.jma.go.jp/bosai/forecast/" target="_blank" rel="noopener noreferrer">일본기상청(JMA)</a>의 공개 예보와 AMeDAS 관측을 가공했습니다. 예보는 약 15분, 관측은 약 5분 간격으로 다시 조회합니다. 강수확률은 예보 시간대 중 최대값입니다. 누락된 관측은 ‘자료 없음’으로 표시하며 예보 값으로 대체하지 않습니다.</footer>
  </main>;
}
function CityCard({ slug }: { slug: string }) {
  const city = japanCities.find(item => item.slug === slug)!;
  return <section className={styles.cityCard}><div className={styles.cityHeading}><h2><Link href={`/japan-weather/${slug}`} prefetch={false}>{city.name}</Link></h2></div>
    <p className={styles.small}>{city.region}</p>
    <div className={styles.cityForecast}><Suspense fallback={<p className={styles.small} role="status">날씨 예보 확인 중…</p>}><CityForecast slug={slug} /></Suspense></div>
    <Suspense fallback={<JapanObservationLoading />}><JapanObservationSection slug={slug} /></Suspense>
    <Link href={`/japan-weather/${slug}`} prefetch={false} className={styles.action}>주간 예보 보기 ↗</Link>
  </section>;
}
async function CityForecast({ slug }: { slug: string }) {
  const result = await getJapanWeather(slug);
  const forecast = result.state === "ready" ? result.data : null, day = forecast?.days[0];
  return forecast && day ? <><div className={styles.cityWeather}><WeatherIcon code={day.code} /><div><strong>{weatherLabel(day.code)}</strong><small>{forecastDate(day.date)} 예보</small></div></div><p className={styles.small}>강수확률 {day.rain === null ? "—" : `${day.rain}%`}</p><p className={styles.small}>발행 {checkedTime(forecast.issuedAt)}</p></> : <p className={styles.small} role="status">예보를 불러오지 못했습니다.</p>;
}

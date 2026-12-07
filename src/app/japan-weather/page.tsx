import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { japanCities, weatherLabel, temperature } from "@/lib/japanWeather";
import { getJapanWeather } from "@/data/discovery";
import { checkedTime, forecastDate, WeatherIcon, DiscoveryLoading } from "@/components/discovery/DiscoveryCommon";
import styles from "@/components/discovery/Discovery.module.css";

export const metadata: Metadata = { title: "일본 여행 날씨 | 취향 보관소", description: "도쿄·오사카·후쿠오카·삿포로·오키나와의 날씨 예보와 주간 기온·강수확률을 확인하세요.", alternates: { canonical: "/japan-weather" } };
export const dynamic = "force-dynamic";
export default function JapanWeatherPage() {
  return <main className={styles.page}><header className={styles.hero}><p className={styles.eyebrow}>JAPAN WEATHER · FORECAST</p><h1>일본 여행 날씨</h1><p className={styles.description}>가고 싶은 도시의 날씨를 먼저 살펴보세요. 도시를 선택하면 주간 예보를 볼 수 있습니다.</p></header>
    <p className={styles.notice}>일본기상청의 <strong>지역 예보</strong>입니다. 실시간 현재 기온이 아니며, 기온은 대표 지점의 섭씨(°C) 기준입니다. 한국·일본 시차는 없습니다.</p>
    <div className={styles.cityGrid}>{japanCities.map(city => <Suspense key={city.slug} fallback={<DiscoveryLoading />}><CityCard slug={city.slug} /></Suspense>)}</div>
    <footer className={styles.source}>출처 <a href="https://www.jma.go.jp/bosai/forecast/" target="_blank" rel="noopener noreferrer">일본기상청(JMA)</a>의 공개 예보를 가공했습니다. 약 15분 간격으로 다시 조회합니다. 강수확률은 제공된 시간대 중 최대값이며, ‘—’는 미제공 값입니다.</footer>
  </main>;
}
async function CityCard({ slug }: { slug: string }) {
  const city = japanCities.find(item => item.slug === slug)!;
  const result = await getJapanWeather(slug);
  const forecast = result.state === "ready" ? result.data : null, day = forecast?.days[0];
  return <section className={styles.cityCard}><div className={styles.cityHeading}><h2><Link href={`/japan-weather/${slug}`} prefetch={false}>{city.name}</Link></h2>{day ? <WeatherIcon code={day.code} /> : null}</div>
    <p className={styles.small}>{city.region}</p>
    {forecast && day ? <><div className={styles.cityWeather}><div><strong>{weatherLabel(day.code)}</strong><small>{forecastDate(day.date)} 예보</small></div></div><div className={styles.temperatures}><span>최저 {temperature(day.low)}</span><span>최고 {temperature(day.high)}</span></div><p className={styles.small}>강수확률 {day.rain === null ? "—" : `${day.rain}%`}</p><p className={styles.small}>발행 {checkedTime(forecast.issuedAt)}</p></> : <p className={styles.small} role="status">예보를 불러오지 못했습니다.</p>}
    <Link href={`/japan-weather/${slug}`} prefetch={false} className={styles.action}>주간 예보 보기 ↗</Link>
  </section>;
}

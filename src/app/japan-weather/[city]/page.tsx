import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { findJapanCity, japanCities, japanDate, temperature, weatherLabel } from "@/lib/japanWeather";
import { JapanObservationSection, JapanObservationLoading } from "@/components/discovery/JapanObservationSection";
import { getJapanWeather } from "@/data/discovery";
import { WeatherIcon, checkedTime, forecastDate, DiscoveryError, DiscoveryLoading } from "@/components/discovery/DiscoveryCommon";
import styles from "@/components/discovery/Discovery.module.css";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const city = findJapanCity((await params).city);
  return { title: city ? `${city.name} 주간 날씨 | 취향 보관소` : "일본 여행 날씨", description: "일본기상청이 제공하는 주간 날씨와 최저·최고 기온, 강수확률을 확인하세요." };
}
export default async function CityWeatherPage({ params }: { params: Promise<{ city: string }> }) {
  const city = findJapanCity((await params).city);
  if (!city) notFound();
  return <main className={styles.page}><Link href="/japan-weather" className={styles.action}>← 일본 주요 도시</Link>
    <header className={styles.hero}><p className={styles.eyebrow}>JAPAN WEATHER · {city.slug.toUpperCase()}</p><h1>{city.name} 여행 날씨</h1><p className={styles.description}>{city.region} 예보와 대표 지점의 기온입니다. 여행 일정을 잡기 전 비·눈 소식과 기온을 확인하세요.</p></header>
    <nav aria-label="일본 날씨 도시 선택" className={styles.cityNav}>{japanCities.map(item => <Link key={item.slug} href={`/japan-weather/${item.slug}`} prefetch={false} aria-current={city.slug === item.slug ? "page" : undefined}>{item.name}</Link>)}</nav>
    <Suspense fallback={<JapanObservationLoading />}><JapanObservationSection slug={city.slug} /></Suspense>
    <h2 className={styles.forecastHeading}>주간 예보</h2>
    <Suspense fallback={<DiscoveryLoading />}><WeekForecast slug={city.slug} /></Suspense>
    <p className={styles.notice}>오늘 관측 기온은 해당 시각까지의 당일 누적 최저·최고이며 확정값이 아닙니다. 주간 기온은 섭씨(°C) 예보입니다. 주간 예보는 도시보다 넓은 지역을 포함할 수 있습니다. 누락된 기온은 ‘자료 없음’ 또는 ‘예보 없음’으로 표시합니다. 강수확률은 제공된 시간대 중 최대값입니다. 주간 신뢰도는 A가 가장 높고 B·C 순입니다. 기상특보와 최신 예보는 출발 전 일본기상청에서 확인해 주세요.</p>
    <footer className={styles.source}>출처 <a href={`https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=${city.office}`} target="_blank" rel="noopener noreferrer">일본기상청(JMA) ↗</a> 공개 예보와 AMeDAS 관측을 가공했습니다. API 제공 범위에 따라 최대 7일을 표시합니다.</footer>
  </main>;
}

async function WeekForecast({ slug }: { slug: string }) {
  const result = await getJapanWeather(slug), today = japanDate();
  return (result.state === "ready" ? <><p className={styles.meta}>예보 발행 {checkedTime(result.data.issuedAt)} · 조회 {checkedTime(result.checkedAt)} · 한국·일본 시간 동일{result.stale ? " · 갱신 지연" : ""}</p>
      <ol className={styles.forecast}>{result.data.days.map(day => <li key={day.date} className={styles.day}><time dateTime={day.date}>{forecastDate(day.date)}</time><WeatherIcon code={day.code} /><p className={styles.dayWeather}>{weatherLabel(day.code)}</p>{day.date === today ? <p className={styles.small}>오늘 기온은 위 관측 영역 참고</p> : <div className={styles.temperatures}><span>{day.low === null ? "최저 예보 없음" : `최저 ${temperature(day.low)}`}</span><span>{day.high === null ? "최고 예보 없음" : `최고 ${temperature(day.high)}`}</span></div>}<small>강수 {day.rain === null ? "—" : `${day.rain}%`}{day.reliability ? ` · 신뢰도 ${day.reliability}` : ""}</small></li>)}</ol>
      <details className={styles.original}><summary>일본어 원문 예보 보기</summary>{result.data.days.filter(day => day.description).map(day => <p key={day.date}>{forecastDate(day.date)} · {day.description}</p>)}</details>
    </> : <DiscoveryError kind="weather" />);
}

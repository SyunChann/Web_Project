import { Cloud, CloudRain, CloudSnow, CloudSun, Gamepad2, Sun } from "lucide-react";
import Image from "next/image";
import { gameImage } from "@/lib/gameDeals";
import { weatherKind } from "@/lib/japanWeather";
import styles from "./Discovery.module.css";
export function WeatherIcon({ code, size = 26 }: { code: string | null; size?: number }) {
  const icons = { sun: Sun, cloud: Cloud, rain: CloudRain, snow: CloudSnow, mixed: CloudSun, unknown: Cloud };
  const Icon = icons[weatherKind(code)]; return <Icon size={size} aria-hidden="true" />;
}
export function GameArtwork({ src, title }: { src: string | null; title: string }) {
  const safe = gameImage(src);
  return <div className={styles.gameImage}>{safe ? <Image src={safe} alt={title} fill sizes="(max-width: 420px) 90px, (max-width: 767px) 50vw, 33vw" unoptimized /> : <Gamepad2 size={32} aria-hidden="true" />}</div>;
}
export function checkedTime(value: string) {
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));
}
export function forecastDate(value: string) {
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", weekday: "short" }).format(new Date(`${value}T00:00:00+09:00`));
}
export function DiscoveryError({ kind }: { kind: "games" | "weather" }) {
  return <div className={styles.empty} role="status"><h2>{kind === "games" ? "게임 할인 정보를 불러오지 못했습니다" : "날씨 예보를 불러오지 못했습니다"}</h2><p>제공처 연결이 지연되고 있습니다. 잠시 후 다시 확인해 주세요.</p></div>;
}
export function DiscoveryLoading() { return <p className={styles.empty} role="status">최신 정보를 확인하고 있습니다.</p>; }

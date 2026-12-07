import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { findJapanCity } from "@/lib/japanWeather";
import { observationBucket, currentObservation, parseJapanObservation, type JapanObservation } from "@/lib/japanObservation";
const options = () => ({ cache: "no-store" as const, signal: AbortSignal.timeout(6000), headers: { Accept: "application/json", "User-Agent": "SyunArchive/1.0 (+https://syun-archive.vercel.app)" } });
const latestTime = cache(unstable_cache(async () => {
  const response = await fetch("https://www.jma.go.jp/bosai/amedas/data/latest_time.txt", options());
  if (!response.ok) throw Error("OBSERVATION_CLOCK");
  return (await response.text()).trim();
}, ["japan-observation-clock-v1"], { revalidate: 300 }));
const observation = unstable_cache(async (slug: string, bucket: string) => {
  const city = findJapanCity(slug);
  if (!city || !/^\d{8}_(00|03|06|09|12|15|18|21)$/.test(bucket)) throw Error("INVALID_OBSERVATION_REQUEST");
  const response = await fetch(`https://www.jma.go.jp/bosai/amedas/data/point/${city.station}/${bucket}.json`, options());
  if (!response.ok) throw Error("OBSERVATION_REQUEST");
  return parseJapanObservation(await response.json(), city);
}, ["japan-observation-point-v1"], { revalidate: 300 });
export async function getJapanObservation(slug: string): Promise<JapanObservation | null> {
  if (!findJapanCity(slug)) return null;
  try {
    const bucket = observationBucket(await latestTime());
    if (!bucket) return null;
    const result = await observation(slug, bucket);
    return currentObservation(result) ? result : null;
  } catch { return null; }
}

import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { requestUpstream } from "@/lib/upstreamRequest";
import { findJapanCity } from "@/lib/japanWeather";
import { observationBucket, currentObservation, parseJapanObservation, type JapanObservation } from "@/lib/japanObservation";
const latestTime = cache(unstable_cache(async () => {
  return requestUpstream("https://www.jma.go.jp/bosai/amedas/data/latest_time.txt", async response => (await response.text()).trim(), 6000);
}, ["japan-observation-clock-v1"], { revalidate: 300 }));
const observation = unstable_cache(async (slug: string, bucket: string) => {
  const city = findJapanCity(slug);
  if (!city || !/^\d{8}_(00|03|06|09|12|15|18|21)$/.test(bucket)) throw Error("INVALID_OBSERVATION_REQUEST");
  return requestUpstream(`https://www.jma.go.jp/bosai/amedas/data/point/${city.station}/${bucket}.json`, async response => parseJapanObservation(await response.json(), city), 6000);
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

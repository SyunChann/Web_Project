import "server-only";
import { unstable_cache } from "next/cache";
import { normalizeDealId, parseGameDeals, parseGameDealDetail, type GameDeal, type GameDealDetail } from "@/lib/gameDeals";
import { findJapanCity, parseJapanForecast, type JapanForecast } from "@/lib/japanWeather";
import { requestUpstream, UpstreamError } from "@/lib/upstreamRequest";

export type DiscoveryResult<T> = { state: "ready"; data: T; checkedAt: string; stale: boolean } | { state: "unavailable"; data: null; reason: "timeout" | "rate-limit" | "invalid-response" | "network" | "upstream" };
const cachedDeals = unstable_cache(async () => {
  const query = new URLSearchParams({ storeID: "1", onSale: "1", pageSize: "24" });
  const data = await requestUpstream(`https://www.cheapshark.com/api/1.0/deals?${query}`, async response => parseGameDeals(await response.json()));
  return { data, checkedAt: new Date().toISOString() };
}, ["discovery-game-deals-v2"], { revalidate: 900 });
const cachedDeal = unstable_cache(async (id: string) => {
  const data = await requestUpstream(`https://www.cheapshark.com/api/1.0/deals?${new URLSearchParams({ id })}`, async response => parseGameDealDetail(await response.json(), id));
  return { data, checkedAt: new Date().toISOString() };
}, ["discovery-game-detail-v2"], { revalidate: 900 });
const cachedWeather = unstable_cache(async (slug: string) => {
  const city = findJapanCity(slug);
  if (!city) throw new UpstreamError("invalid-response");
  const data = await requestUpstream(`https://www.jma.go.jp/bosai/forecast/data/forecast/${city.office}.json`, async response => parseJapanForecast(await response.json(), city));
  return { data, checkedAt: new Date().toISOString() };
}, ["discovery-japan-weather-v2"], { revalidate: 900 });
async function resolve<T>(operation: () => Promise<{ data: T; checkedAt: string }>): Promise<DiscoveryResult<T>> {
  try {
    const result = await operation(), age = Date.now() - Date.parse(result.checkedAt);
    if (!Number.isFinite(age) || age > 2 * 3600000) return { state: "unavailable", data: null, reason: "upstream" };
    return { state: "ready", ...result, stale: age > 30 * 60000 };
  } catch (error) {
    return { state: "unavailable", data: null, reason: error instanceof UpstreamError ? error.reason : "network" };
  }
}
export function getGameDeals(): Promise<DiscoveryResult<GameDeal[]>> { return resolve(cachedDeals); }
export async function getGameDeal(id: string): Promise<DiscoveryResult<GameDealDetail>> {
  const normalized = normalizeDealId(id);
  return normalized ? resolve(() => cachedDeal(normalized)) : { state: "unavailable", data: null, reason: "invalid-response" };
}
export async function getJapanWeather(slug: string): Promise<DiscoveryResult<JapanForecast>> {
  if (!findJapanCity(slug)) return { state: "unavailable", data: null, reason: "invalid-response" };
  const result = await resolve(() => cachedWeather(slug));
  if (result.state === "ready" && Date.now() - Date.parse(result.data.issuedAt) > 24 * 3600000) return { state: "unavailable", data: null, reason: "upstream" };
  return result;
}

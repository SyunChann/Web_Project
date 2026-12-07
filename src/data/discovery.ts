import "server-only";
import { unstable_cache } from "next/cache";
import { normalizeDealId, parseGameDeals, parseGameDealDetail, type GameDeal, type GameDealDetail } from "@/lib/gameDeals";
import { findJapanCity, parseJapanForecast, type JapanForecast } from "@/lib/japanWeather";

export type DiscoveryResult<T> = { state: "ready"; data: T; checkedAt: string; stale: boolean } | { state: "unavailable"; data: null; reason: "timeout" | "rate-limit" | "invalid-response" | "network" | "upstream" };
class DiscoveryError extends Error { constructor(public reason: Extract<DiscoveryResult<never>, { state: "unavailable" }>["reason"]) { super(reason); } }
async function json(url: string) {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000), headers: { Accept: "application/json", "User-Agent": "SyunArchive/1.0 (+https://syun-archive.vercel.app)" } });
  if (!response.ok) throw new DiscoveryError(response.status === 429 ? "rate-limit" : "upstream");
  try { return await response.json() as unknown; } catch { throw new DiscoveryError("invalid-response"); }
}
const cachedDeals = unstable_cache(async () => {
  const query = new URLSearchParams({ storeID: "1", onSale: "1", pageSize: "24" });
  const raw = await json(`https://www.cheapshark.com/api/1.0/deals?${query}`);
  try { return { data: parseGameDeals(raw), checkedAt: new Date().toISOString() }; } catch { throw new DiscoveryError("invalid-response"); }
}, ["discovery-game-deals-v1"], { revalidate: 900 });
const cachedDeal = unstable_cache(async (id: string) => {
  const raw = await json(`https://www.cheapshark.com/api/1.0/deals?${new URLSearchParams({ id })}`);
  try { return { data: parseGameDealDetail(raw, id), checkedAt: new Date().toISOString() }; } catch { throw new DiscoveryError("invalid-response"); }
}, ["discovery-game-detail-v1"], { revalidate: 900 });
const cachedWeather = unstable_cache(async (slug: string) => {
  const city = findJapanCity(slug);
  if (!city) throw new DiscoveryError("invalid-response");
  const raw = await json(`https://www.jma.go.jp/bosai/forecast/data/forecast/${city.office}.json`);
  try { return { data: parseJapanForecast(raw, city), checkedAt: new Date().toISOString() }; } catch { throw new DiscoveryError("invalid-response"); }
}, ["discovery-japan-weather-v1"], { revalidate: 900 });
async function resolve<T>(operation: () => Promise<{ data: T; checkedAt: string }>): Promise<DiscoveryResult<T>> {
  try {
    const result = await operation(), age = Date.now() - Date.parse(result.checkedAt);
    if (!Number.isFinite(age) || age > 2 * 3600000) return { state: "unavailable", data: null, reason: "upstream" };
    return { state: "ready", ...result, stale: age > 30 * 60000 };
  } catch (error) {
    const name = error && typeof error === "object" && "name" in error ? error.name : "";
    return { state: "unavailable", data: null, reason: error instanceof DiscoveryError ? error.reason : name === "TimeoutError" || name === "AbortError" ? "timeout" : "network" };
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

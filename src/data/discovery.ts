import "server-only";
import { unstable_cache } from "next/cache";
import { normalizeDealId, parseGameDeals, parseGameDealDetail, parseSteamKrwSpecials, type GameDeal, type GameDealDetail, type SteamKrwDeal } from "@/lib/gameDeals";
import { GAME_DEALS_PAGE_SIZE, GAME_DEALS_MAX_PAGES, validGameDealPage } from "@/lib/gameDealBrowse";
import { findJapanCity, parseJapanForecast, type JapanForecast } from "@/lib/japanWeather";
import { requestUpstream, UpstreamError } from "@/lib/upstreamRequest";

export type DiscoveryResult<T> = { state: "ready"; data: T; checkedAt: string; stale: boolean } | { state: "unavailable"; data: null; reason: "timeout" | "rate-limit" | "invalid-response" | "network" | "upstream" };
export type GameDealsPage = { deals: GameDeal[]; hasMore: boolean; nextPage: number | null };
const cachedSteamSpecials = unstable_cache(async () => {
  const data = await requestUpstream("https://store.steampowered.com/api/featuredcategories?cc=kr&l=koreana", async response => parseSteamKrwSpecials(await response.json()));
  return { data, checkedAt: new Date().toISOString() };
}, ["discovery-steam-krw-specials-v1"], { revalidate: 900 });
const cachedDeals = unstable_cache(async (page: number) => {
  const query = new URLSearchParams({ storeID: "1", onSale: "1", pageSize: String(GAME_DEALS_PAGE_SIZE), pageNumber: String(page) });
  const data = await requestUpstream(`https://www.cheapshark.com/api/1.0/deals?${query}`, async response => {
    const raw: unknown = await response.json();
    const deals = parseGameDeals(raw);
    const hasMore = Array.isArray(raw) && raw.length >= GAME_DEALS_PAGE_SIZE && page + 1 < GAME_DEALS_MAX_PAGES;
    return { deals, hasMore, nextPage: hasMore ? page + 1 : null };
  });
  return { data, checkedAt: new Date().toISOString() };
}, ["discovery-game-deals-v3"], { revalidate: 900 });
const cachedSteamSpecials = unstable_cache(async () => {
  const data = await requestUpstream("https://store.steampowered.com/api/featuredcategories?cc=kr&l=koreana", async response => parseSteamKrwSpecials(await response.json()));
  return { data, checkedAt: new Date().toISOString() };
}, ["discovery-steam-krw-specials-v1"], { revalidate: 900 });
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
export function getGameDealsPage(page: unknown = 0): Promise<DiscoveryResult<GameDealsPage>> {
  return validGameDealPage(page) ? resolve(() => cachedDeals(page)) : Promise.resolve({ state: "unavailable", data: null, reason: "invalid-response" });
}
export function getSteamKrwSpecials(): Promise<DiscoveryResult<SteamKrwDeal[]>> {
  return resolve(() => cachedSteamSpecials());
}
export async function getGameDeals(): Promise<DiscoveryResult<GameDeal[]>> {
  const result = await getGameDealsPage(0);
  return result.state === "ready" ? { ...result, data: result.data.deals } : result;
}
export function getSteamKrwSpecials(): Promise<DiscoveryResult<SteamKrwDeal[]>> {
  return resolve(() => cachedSteamSpecials());
}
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

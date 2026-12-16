export type GameDeal = {
  id: string; title: string; salePrice: number; normalPrice: number; savings: number;
  thumbnail: string | null; steamAppId: string | null; reviewPercent: number | null; reviewCount: number | null;
};
export type GameDealDetail = { deal: GameDeal; lowestPrice: number | null; lowestAt: string | null };
const row = (v: unknown): Record<string, unknown> | null => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : null;
function amount(v: unknown): number | null {
  if ((typeof v !== "string" && typeof v !== "number") || String(v).trim() === "") return null;
  const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 100000 ? n : null;
}
export function normalizeDealId(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 600) return null;
  let id = value;
  try { if (id.includes("%")) id = decodeURIComponent(id); } catch { return null; }
  return /^[A-Za-z0-9+/_=-]{6,200}$/.test(id) ? id : null;
}
export function gameDealPath(id: string) { return `/game-deals/${encodeURIComponent(id)}`; }
export function gameDealPurchaseUrl(id: string) {
  const valid = normalizeDealId(id); if (!valid) return null;
  return `https://www.cheapshark.com/redirect?${new URLSearchParams({ dealID: valid })}`;
}
export function gameImage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    const allowed = ["cheapshark.com", "steamstatic.com", "steampowered.com"];
    return url.protocol === "https:" && !url.username && !url.password && !url.port
      && allowed.some(host => url.hostname === host || url.hostname.endsWith(`.${host}`)) ? url.href : null;
  } catch { return null; }
}
function parseDeal(value: unknown, idOverride?: string, detail = false): GameDeal | null {
  const r = row(value); if (!r || String(r.storeID ?? r.storeId) !== "1") return null;
  const id = normalizeDealId(idOverride ?? r.dealID);
  const title = detail ? r.name : r.title;
  const salePrice = amount(r.salePrice), normalPrice = amount(detail ? r.retailPrice : r.normalPrice);
  if (!id || typeof title !== "string" || !title.trim() || title.length > 300 || salePrice === null || normalPrice === null || salePrice > normalPrice) return null;
  const rawSteam = r.steamAppID ?? r.steamAppId;
  const steam = typeof rawSteam === "string" || typeof rawSteam === "number" ? String(rawSteam) : "";
  const percent = amount(r.steamRatingPercent);
  const count = typeof r.steamRatingCount === "number" || typeof r.steamRatingCount === "string" && r.steamRatingCount.trim() ? Number(r.steamRatingCount) : NaN;
  return { id, title: title.trim(), salePrice, normalPrice,
    savings: normalPrice > 0 ? Math.round((1 - salePrice / normalPrice) * 100) : 0,
    thumbnail: gameImage(r.thumb), steamAppId: /^[1-9]\d{0,9}$/.test(steam) ? steam : null,
    reviewPercent: percent !== null && percent <= 100 ? percent : null,
    reviewCount: Number.isSafeInteger(count) && count >= 0 && count <= 2000000000 ? count : null };
}
export function parseGameDeals(value: unknown): GameDeal[] {
  if (!Array.isArray(value)) throw Error("INVALID_DEALS");
  const result: GameDeal[] = [], seen = new Set<string>();
  for (const raw of value.slice(0, 60)) {
    const deal = parseDeal(raw);
    if (!deal || deal.salePrice >= deal.normalPrice || seen.has(deal.id)) continue;
    seen.add(deal.id); result.push(deal);
  }
  if (value.length && !result.length) throw Error("INVALID_DEALS");
  return result;
}
export function parseGameDealDetail(value: unknown, id: string): GameDealDetail {
  const r = row(value); const deal = parseDeal(r?.gameInfo, id, true);
  if (!deal) throw Error("INVALID_DEAL");
  const lowest = row(r?.cheapestPrice);
  const price = amount(lowest?.price);
  // Epoch seconds exceed the bounded price range.
  const rawDate = Number(lowest?.date);
  const date = Number.isSafeInteger(rawDate) && rawDate > 0 && rawDate < 4102444800 ? new Date(rawDate * 1000).toISOString() : null;
  return { deal, lowestPrice: price, lowestAt: date };
}
export function usd(value: number) { return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value); }

// Steam store featured categories (cc=kr) report Korean prices in minor units
// (won x 100). Only the specials category is used; it returns about 10 items,
// so the CheapShark list below it keeps search, pagination and detail pages.
export type SteamKrwDeal = {
  appId: string; title: string; salePriceKrw: number; normalPriceKrw: number;
  savings: number; thumbnail: string | null; discountEndsAt: string | null;
};
function krwAmount(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > 100000000) return null;
  return Math.round(value / 100);
}
export function parseSteamKrwSpecials(value: unknown): SteamKrwDeal[] {
  const specials = row(row(value)?.specials);
  if (!specials || specials.id !== "cat_specials" || !Array.isArray(specials.items)) throw Error("INVALID_STEAM_SPECIALS");
  const result: SteamKrwDeal[] = [], seen = new Set<string>();
  for (const raw of specials.items.slice(0, 10)) {
    const item = row(raw);
    if (!item || item.currency !== "KRW" || item.discounted !== true) continue;
    const appId = typeof item.id === "number" && Number.isSafeInteger(item.id) ? String(item.id) : "";
    const salePriceKrw = krwAmount(item.final_price), normalPriceKrw = krwAmount(item.original_price);
    const savings = typeof item.discount_percent === "number" && Number.isSafeInteger(item.discount_percent) ? item.discount_percent : null;
    if (!/^[1-9]\d{0,9}$/.test(appId) || seen.has(appId) || typeof item.name !== "string" || !item.name.trim() || item.name.length > 300) continue;
    if (salePriceKrw === null || normalPriceKrw === null || salePriceKrw >= normalPriceKrw || savings === null || savings <= 0 || savings > 100) continue;
    const ends = typeof item.discount_expiration === "number" && Number.isSafeInteger(item.discount_expiration) && item.discount_expiration > 0 && item.discount_expiration < 4102444800
      ? new Date(item.discount_expiration * 1000).toISOString() : null;
    seen.add(appId);
    result.push({ appId, title: item.name.trim(), salePriceKrw, normalPriceKrw, savings,
      thumbnail: gameImage(item.large_capsule_image) ?? gameImage(item.header_image), discountEndsAt: ends });
  }
  if (specials.items.length && !result.length) throw Error("INVALID_STEAM_SPECIALS");
  return result;
}
export function steamStoreUrl(appId: string) {
  return /^[1-9]\d{0,9}$/.test(appId) ? `https://store.steampowered.com/app/${appId}/?cc=kr` : null;
}
export function krw(value: number) { return new Intl.NumberFormat("ko-KR", { style: "currency", currency: "KRW", maximumFractionDigits: 0 }).format(value); }

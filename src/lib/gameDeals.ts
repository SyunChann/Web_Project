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

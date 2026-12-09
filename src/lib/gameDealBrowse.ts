import type { GameDeal } from "./gameDeals";
export const GAME_DEALS_PAGE_SIZE = 60;
export const GAME_DEALS_MAX_PAGES = 20;
export function validGameDealPage(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value < GAME_DEALS_MAX_PAGES;
}
export type DealFilters = { query: string; minimumDiscount: number; maximumPrice: number | null; minimumReview: number; sort: string };
export function filterGameDeals(deals: readonly GameDeal[], filters: DealFilters): GameDeal[] {
  const query = filters.query.trim().toLocaleLowerCase();
  const list = deals.filter(deal =>
    deal.title.toLocaleLowerCase().includes(query) && deal.savings >= filters.minimumDiscount &&
    (filters.maximumPrice === null || deal.salePrice <= filters.maximumPrice) &&
    (filters.minimumReview === 0 || deal.reviewPercent !== null && (deal.reviewCount ?? 0) > 0 && deal.reviewPercent >= filters.minimumReview));
  if (filters.sort === "price") list.sort((a,b) => a.salePrice - b.salePrice || b.savings - a.savings);
  else if (filters.sort === "discount") list.sort((a,b) => b.savings - a.savings || a.salePrice - b.salePrice);
  else if (filters.sort === "review") list.sort((a,b) =>
    ((b.reviewCount ?? 0) > 0 ? b.reviewPercent ?? -1 : -1) - ((a.reviewCount ?? 0) > 0 ? a.reviewPercent ?? -1 : -1) ||
    (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
  return list;
}
export function mergeGameDeals(current: readonly GameDeal[], incoming: readonly GameDeal[]): GameDeal[] {
  const seen = new Set(current.map(deal => deal.id));
  return [...current, ...incoming.filter(deal => { if (seen.has(deal.id)) return false; seen.add(deal.id); return true; })];
}

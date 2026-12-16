export const convenienceChains = [
  { key: "seven_eleven", label: "세븐일레븐", host: "sej.co.jp" },
  { key: "familymart", label: "패밀리마트", host: "family.co.jp" },
  { key: "lawson", label: "로손", host: "lawson.co.jp" },
] as const;
export type ConvenienceChain = typeof convenienceChains[number]["key"];
export type ConvenienceQuery = { chain: ConvenienceChain | ""; q: string; sort: "release" | "price-low" | "price-high"; page: number };
export type ConvenienceItem = {
  id: number | string; chain: ConvenienceChain; product_name: string;
  price_jpy: number | null; release_date: string | null; category: string | null;
  product_url: string; image_url: string | null; collected_at: string;
};
export const conveniencePageSize = 24;
type Params = Record<string, string | string[] | undefined>;
export function convenienceQuery(params: Params): ConvenienceQuery {
  const single = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  const rawChain = single("chain"), rawSort = single("sort"), rawPage = single("page");
  return {
    chain: convenienceChains.some(chain => chain.key === rawChain) ? rawChain as ConvenienceChain : "",
    q: single("q").replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 80),
    sort: rawSort === "price-low" || rawSort === "price-high" ? rawSort : "release",
    page: /^\d+$/.test(rawPage) && Number.isSafeInteger(Number(rawPage)) ? Math.min(10000, Math.max(1, Number(rawPage))) : 1,
  };
}
export function convenienceHref(query: ConvenienceQuery, page = 1) {
  const params = new URLSearchParams();
  if (query.chain) params.set("chain", query.chain);
  if (query.q) params.set("q", query.q);
  if (query.sort !== "release") params.set("sort", query.sort);
  if (page > 1) params.set("page", String(page));
  return "/japan-convenience" + (params.size ? "?" + params.toString() : "");
}
export function conveniencePattern(value: string) { return "%" + value.replace(/[\\%_]/g, "\\$&") + "%"; }
export function convenienceUrl(raw: string | null, chain: ConvenienceChain) {
  if (!raw) return null;
  try {
    const url = new URL(raw), host = convenienceChains.find(item => item.key === chain)?.host;
    return host && url.protocol === "https:" && !url.username && !url.password && !url.port
      && (url.hostname === host || url.hostname.endsWith("." + host)) ? url.href : null;
  } catch { return null; }
}
export function convenienceDate(raw: string | null) {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const date = new Date(raw + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === raw ? raw.replaceAll("-", ".") : null;
}
export function convenienceCollectedTime(raw: string | null) {
  if (!raw || !Number.isFinite(Date.parse(raw))) return "확인되지 않음";
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(raw));
}

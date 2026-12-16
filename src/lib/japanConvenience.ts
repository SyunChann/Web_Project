export const convenienceChains = [
  { key: "seven_eleven", label: "세븐일레븐", host: "sej.co.jp" },
  { key: "familymart", label: "패밀리마트", host: "family.co.jp" },
  { key: "lawson", label: "로손", host: "lawson.co.jp" },
] as const;
export type ConvenienceChain = typeof convenienceChains[number]["key"];
export type ConvenienceQuery = { chain: ConvenienceChain | ""; q: string; sort: "featured" | "recent" | "price-low" | "price-high"; page: number; week: string };
export type ConvenienceItem = {
  id: number | string; chain: ConvenienceChain; product_name: string;
  price_jpy: number | null; release_date: string | null; category: string | null;
  product_url: string; image_url: string | null; collected_at: string;
};
export const conveniencePageSize = 12;
export type ConvenienceWeek = { key: string; count: number; collectedAt: string | null };
type Params = Record<string, string | string[] | undefined>;
export function convenienceQuery(params: Params): ConvenienceQuery {
  const single = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  const rawChain = single("chain"), rawSort = single("sort"), rawPage = single("page"), rawWeek = single("week");
  return {
    week: convenienceWeekRange(rawWeek) ? rawWeek : "",
    chain: convenienceChains.some(chain => chain.key === rawChain) ? rawChain as ConvenienceChain : "",
    q: single("q").replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 80),
    sort: rawSort === "price-low" || rawSort === "price-high" || rawSort === "recent" ? rawSort : rawSort === "release" ? "recent" : "featured",
    page: /^\d+$/.test(rawPage) && Number.isSafeInteger(Number(rawPage)) ? Math.min(10000, Math.max(1, Number(rawPage))) : 1,
  };
}
export function convenienceHref(query: ConvenienceQuery, page = 1) {
  const params = new URLSearchParams();
  if (query.week) params.set("week", query.week);
  if (query.chain) params.set("chain", query.chain);
  if (query.q) params.set("q", query.q);
  if (query.sort !== "featured") params.set("sort", query.sort);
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

export function convenienceWeekStart(raw: string | null) {
  if (!convenienceDate(raw)) return null;
  const date = new Date(raw! + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0, 10);
}
export function convenienceWeekRange(key: string) {
  if (!key || convenienceWeekStart(key) !== key) return null;
  const end = new Date(key + "T00:00:00Z");
  end.setUTCDate(end.getUTCDate() + 7);
  if (end.getUTCFullYear() > 9999) return null;
  return { start: key, end: end.toISOString().slice(0, 10) };
}
export function convenienceWeekLabel(key: string) {
  const range = convenienceWeekRange(key);
  if (!range) return "주간 신상품";
  const last = new Date(range.end + "T00:00:00Z");
  last.setUTCDate(last.getUTCDate() - 1);
  const end = last.toISOString().slice(0, 10);
  return range.start.replaceAll("-", ".") + " ~ " + (end.slice(0, 4) === range.start.slice(0, 4) ? end.slice(5) : end).replaceAll("-", ".");
}
export function convenienceDefaultWeek(weeks: ConvenienceWeek[], now = Date.now()) {
  const current = convenienceWeekStart(new Date(now + 9 * 3600000).toISOString().slice(0, 10))!;
  const dated = weeks.filter(week => !!convenienceWeekRange(week.key)).sort((a, b) => b.key.localeCompare(a.key));
  return dated.find(week => week.key === current)?.key
    ?? dated.find(week => week.key < current)?.key
    ?? dated.at(-1)?.key
    ?? current;
}

export function convenienceWeekFilter(key: string) {
  const range = convenienceWeekRange(key);
  if (!range) return null;
  const since = new Date(Date.parse(range.start + "T00:00:00Z") - 9 * 3600000).toISOString();
  const until = new Date(Date.parse(range.end + "T00:00:00Z") - 9 * 3600000).toISOString();
  return "and(release_date.gte." + range.start + ",release_date.lt." + range.end + "),and(release_date.is.null,collected_at.gte." + since + ",collected_at.lt." + until + ")";
}
export function convenienceWeeklyCaption(key: string, now = Date.now()) {
  const current = convenienceWeekStart(new Date(now + 9 * 3600000).toISOString().slice(0, 10));
  return key === current ? "이번 주 신상품" : "주간 신상품";
}

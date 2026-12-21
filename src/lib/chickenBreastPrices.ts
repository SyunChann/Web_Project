import "server-only";
import { observeApi } from "@/lib/apiMonitoring";
import type { ApiObservation } from "@/lib/apiMonitoringModel";
import { createSupabasePublicClient } from "@/lib/supabase/public";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type",
};
const fields = "product_name,brand,store,product_url,image_url,price_krw,shipping_krw,total_weight_g,category,price_per_100g,collected_at";
export type ChickenPrice = {
  product_name: string; brand: string | null; store: string; product_url: string; image_url: string | null;
  price_krw: number; shipping_krw: number | null; total_weight_g: number;
  category: string; price_per_100g: number | null; collected_at: string;
};
const allowed = new Set(["limit", "offset", "brand", "store", "category", "collected_at"]);
// 수집 작업이 배치 시각을 몇 분 앞당겨 적어도 최신 배치가 숨지 않도록 허용하는 오차입니다.
const collectedAtSkewMs = 15 * 60 * 1000;

export function koreaPriceDates(now = Date.now()) {
  const date = new Date(now + 9 * 3600000).toISOString().slice(0, 10);
  const start = Date.parse(date + "T00:00:00Z") - 9 * 3600000;
  return { date, since: new Date(start - 86400000).toISOString(), until: new Date(start + 86400000).toISOString() };
}

export function parseChickenPriceQuery(url: URL) {
  for (const key of url.searchParams.keys()) {
    if (!allowed.has(key) || url.searchParams.getAll(key).length !== 1) throw Error("Invalid parameter");
  }
  function integer(key: string, fallback: number, min: number, max: number) {
    const raw = url.searchParams.get(key);
    if (raw === null) return fallback;
    if (!/^\d+$/.test(raw)) throw Error("Invalid integer");
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < min || value > max) throw Error("Out of range");
    return value;
  }
  const filters: Record<string, string> = {};
  for (const key of ["brand", "store", "category"]) {
    const value = url.searchParams.get(key);
    if (value !== null) {
      if (!value.trim() || value.length > 80 || /[\x00-\x1f]/.test(value)) throw Error("Invalid filter");
      filters[key] = value.trim();
    }
  }
  const collectedAt = url.searchParams.get("collected_at");
  if (collectedAt !== null && (collectedAt.length > 64 || !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(collectedAt) || !Number.isFinite(Date.parse(collectedAt)))) throw Error("Invalid timestamp");
  const dates = koreaPriceDates();
  if (collectedAt && (Date.parse(collectedAt) < Date.parse(dates.since) || Date.parse(collectedAt) >= Date.parse(dates.until) || Date.parse(collectedAt) > Date.now() + collectedAtSkewMs)) throw Error("Timestamp outside today/yesterday");
  return { limit: integer("limit", 20, 1, 100), offset: integer("offset", 0, 0, 10000), filters, collectedAt, dates };
}

function json(body: unknown, status = 200, until = koreaPriceDates().until) {
  const ttl = Math.max(0, Math.min(300, Math.floor((Date.parse(until) - Date.now()) / 1000)));
  return Response.json(body, { status, headers: { ...cors,
    "Cache-Control": status === 200 ? `public, max-age=${Math.min(60, ttl)}, s-maxage=${ttl}` : "no-store",
  } });
}

export function chickenPricesOPTIONS() {
  return new Response(null, { status: 204, headers: { ...cors, "Access-Control-Max-Age": "86400", "Cache-Control": "public, max-age=86400" } });
}

export type ChickenPriceResult = {
  items: ChickenPrice[]; collectedAt: string | null;
  dates: ReturnType<typeof koreaPriceDates>; hasMore: boolean;
};

async function readChickenPrices(options: ReturnType<typeof parseChickenPriceQuery>): Promise<ChickenPriceResult> {
  const db = createSupabasePublicClient();
  if (!db) throw Error("Database unavailable");
  const signal = AbortSignal.timeout(8000);
  let collectedAt = options.collectedAt;
  if (!collectedAt) {
    const latest = await db.from("chicken_breast_prices").select("collected_at")
      .gte("collected_at", options.dates.since).lt("collected_at", options.dates.until)
      .lte("collected_at", new Date(Date.now() + collectedAtSkewMs).toISOString())
      .order("collected_at", { ascending: false }).limit(1).abortSignal(signal).maybeSingle();
    if (latest.error) throw Error("Latest query failed");
    collectedAt = latest.data?.collected_at ?? null;
  }
  let items: ChickenPrice[] = [];
  if (collectedAt) {
    let query = db.from("chicken_breast_prices").select(fields).eq("collected_at", collectedAt);
    for (const [key, value] of Object.entries(options.filters)) query = query.eq(key, value);
    const result = await query.order("price_per_100g", { ascending: true, nullsFirst: false })
      .order("price_krw", { ascending: true }).order("id", { ascending: true })
      .range(options.offset, options.offset + options.limit).abortSignal(signal);
    if (result.error) throw Error("Price query failed");
    items = result.data ?? [];
  }
  const hasMore = items.length > options.limit;
  return { items: items.slice(0, options.limit), collectedAt, dates: options.dates, hasMore };
}

// 카카오 챗봇 등 서버 내부 재사용용. 모니터링은 이 함수에서 한 번만 기록합니다.
export async function getLatestChickenPrices(limit = 20): Promise<ChickenPriceResult> {
  let observation: ApiObservation = { state: "upstream-error", httpStatus: 503 };
  return observeApi("chicken-prices", async () => {
    const result = await readChickenPrices({
      limit, offset: 0, filters: {}, collectedAt: null, dates: koreaPriceDates(),
    });
    observation = { state: result.items.length ? "ok" : "empty", sourceUpdatedAt: result.collectedAt };
    return result;
  }, () => observation);
}

export async function chickenPricesGET(request: Request) {
  let options: ReturnType<typeof parseChickenPriceQuery>;
  try { options = parseChickenPriceQuery(new URL(request.url)); }
  catch { return json({ error: { code: "INVALID_QUERY", message: "조회 조건을 확인해 주세요." } }, 400); }
  let observation: ApiObservation = { state: "upstream-error", httpStatus: 503 };
  return observeApi("chicken-prices", async () => {
    try {
      const { items, collectedAt, hasMore } = await readChickenPrices(options);
      observation = { state: items.length ? "ok" : "empty", sourceUpdatedAt: collectedAt };
      return json({
        data: items,
        meta: { currency: "KRW", collected_at: collectedAt,
          date: options.dates.date, timezone: "Asia/Seoul",
          data_date: collectedAt ? koreaPriceDates(Date.parse(collectedAt)).date : null,
          is_fallback: collectedAt ? koreaPriceDates(Date.parse(collectedAt)).date !== options.dates.date : false,
          collection_schedule_kst: ["08:00", "20:00"],
          limit: options.limit, offset: options.offset, has_more: hasMore,
          next_offset: hasMore ? options.offset + options.limit : null,
          sort: "price_per_100g", filters: options.filters },
      }, 200, options.dates.until);
    } catch {
      return json({ error: { code: "DATA_UNAVAILABLE", message: "가격 데이터를 조회할 수 없습니다." } }, 503);
    }
  }, () => observation);
}

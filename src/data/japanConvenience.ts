import "server-only";
import { observeApi } from "@/lib/apiMonitoring";
import { unstable_cache } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { convenienceDefaultWeek, conveniencePageSize, conveniencePattern, convenienceWeekRange, convenienceWeekFilter, type ConvenienceItem, type ConvenienceQuery, type ConvenienceWeek } from "@/lib/japanConvenience";

const fields = "id,chain,product_name,price_jpy,release_date,category,product_url,image_url,collected_at";
export type ConvenienceResult = { state: "ready" | "unavailable"; items: ConvenienceItem[]; count: number; page: number; collectedAt: string | null; weeks: ConvenienceWeek[]; week: string };
const readWeeks = unstable_cache(async (chain: string, q: string): Promise<ConvenienceWeek[]> => {
  const db = createSupabasePublicClient();
  if (!db) throw Error("Convenience data unavailable");
  const result = await db.rpc("jp_convenience_item_weeks_v1", { p_chain: chain || null, p_query: q || null }).abortSignal(AbortSignal.timeout(8000));
  if (result.error || !Array.isArray(result.data)) throw Error("Convenience weeks unavailable");
  return result.data.map((row: { week_start: string | null; item_count: number | string; collected_at: string | null }) => ({
    key: row.week_start ?? "", count: Number(row.item_count), collectedAt: row.collected_at,
  })).filter(week => !!convenienceWeekRange(week.key));
}, ["japan-convenience-item-weeks-v2"], { revalidate: 300 });

const read = unstable_cache(async (options: ConvenienceQuery) => {
  const db = createSupabasePublicClient();
  if (!db) throw Error("Convenience data unavailable");
  const signal = AbortSignal.timeout(8000);
  async function items(page: number) {
    let query = db!.from("jp_convenience_new_items").select(fields, { count: "exact" });
    if (options.chain) query = query.eq("chain", options.chain);
    if (options.q) query = query.ilike("product_name", conveniencePattern(options.q));
    const filter = convenienceWeekFilter(options.week);
    if (!filter) throw Error("Invalid product week");
    query = query.or(filter);
    if (options.sort === "price-low" || options.sort === "price-high") query = query.order("price_jpy", { ascending: options.sort === "price-low", nullsFirst: false });
    return query.order("collected_at", { ascending: false }).order("id", { ascending: false })
      .range((page - 1) * conveniencePageSize, page * conveniencePageSize - 1).abortSignal(signal);
  }
  let firstPage = options.page;
  let first = await items(firstPage);
  // 주차 상품 수가 줄면 PostgREST는 총 개수 대신 416 범위 오류를 줄 수 있습니다.
  if (first.status === 416 && first.error?.code === "PGRST103") {
    firstPage = 1;
    first = await items(firstPage);
  }
  if (first.error) throw Error("Convenience query failed");
  const count = first.count ?? 0;
  const page = Math.min(options.page, Math.max(1, Math.ceil(count / conveniencePageSize)));
  const result = page === firstPage ? first : await items(page);
  if (result.error) throw Error("Convenience page failed");
  return { items: (result.data ?? []) as ConvenienceItem[], count, page };
}, ["japan-convenience-items-fallback-week-v4"], { revalidate: 300 });

async function readConvenienceItems(options: ConvenienceQuery): Promise<ConvenienceResult> {
  try {
    const weeks = await readWeeks(options.chain, options.q);
    const week = options.week || convenienceDefaultWeek(weeks);
    const result = await read({ ...options, week });
    const collectedAt = weeks.map(item => item.collectedAt).filter((value): value is string => !!value).sort().at(-1) ?? null;
    return { state: "ready", ...result, collectedAt, weeks, week };
  } catch {
    return { state: "unavailable", items: [], count: 0, page: options.page, collectedAt: null, weeks: [], week: options.week };
  }
}

export async function getJapanConvenienceItems(options: ConvenienceQuery): Promise<ConvenienceResult> {
  return observeApi("japan-convenience", () => readConvenienceItems(options), result => ({
    state: result.state === "unavailable" ? "upstream-error" : result.items.length ? "ok" : "empty",
    sourceUpdatedAt: result.collectedAt,
    httpStatus: result.state === "unavailable" ? 503 : undefined,
  }));
}

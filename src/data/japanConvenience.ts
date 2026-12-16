import "server-only";
import { unstable_cache } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { convenienceDefaultWeek, conveniencePageSize, conveniencePattern, convenienceWeekRange, type ConvenienceItem, type ConvenienceQuery, type ConvenienceWeek } from "@/lib/japanConvenience";

const fields = "id,chain,product_name,price_jpy,release_date,category,product_url,image_url,collected_at";
export type ConvenienceResult = { state: "ready" | "unavailable"; items: ConvenienceItem[]; count: number; page: number; collectedAt: string | null; weeks: ConvenienceWeek[]; week: string };
const readWeeks = unstable_cache(async (chain: string, q: string): Promise<ConvenienceWeek[]> => {
  const db = createSupabasePublicClient();
  if (!db) throw Error("Convenience data unavailable");
  const result = await db.rpc("jp_convenience_release_weeks_v1", { p_chain: chain || null, p_query: q || null }).abortSignal(AbortSignal.timeout(8000));
  if (result.error || !Array.isArray(result.data)) throw Error("Convenience weeks unavailable");
  return result.data.map((row: { week_start: string | null; item_count: number | string; collected_at: string | null }) => ({
    key: row.week_start ?? "unknown", count: Number(row.item_count), collectedAt: row.collected_at,
  }));
}, ["japan-convenience-release-weeks-v1"], { revalidate: 300 });

const read = unstable_cache(async (options: ConvenienceQuery) => {
  const db = createSupabasePublicClient();
  if (!db) throw Error("Convenience data unavailable");
  const signal = AbortSignal.timeout(8000);
  async function items(page: number) {
    let query = db!.from("jp_convenience_new_items").select(fields, { count: "exact" });
    if (options.chain) query = query.eq("chain", options.chain);
    if (options.q) query = query.ilike("product_name", conveniencePattern(options.q));
    const range = convenienceWeekRange(options.week);
    if (options.week === "unknown") query = query.is("release_date", null);
    else if (range) query = query.gte("release_date", range.start).lt("release_date", range.end);
    else throw Error("Invalid release week");
    if (options.sort === "featured") query = query.order("image_url", { ascending: true, nullsFirst: false });
    if (options.sort === "price-low" || options.sort === "price-high") query = query.order("price_jpy", { ascending: options.sort === "price-low", nullsFirst: false });
    return query.order("release_date", { ascending: false, nullsFirst: false })
      .order("collected_at", { ascending: false }).order("id", { ascending: false })
      .range((page - 1) * conveniencePageSize, page * conveniencePageSize - 1).abortSignal(signal);
  }
  const first = await items(options.page);
  if (first.error) throw Error("Convenience query failed");
  const count = first.count ?? 0;
  const page = Math.min(options.page, Math.max(1, Math.ceil(count / conveniencePageSize)));
  const result = page === options.page ? first : await items(page);
  if (result.error) throw Error("Convenience page failed");
  return { items: (result.data ?? []) as ConvenienceItem[], count, page };
}, ["japan-convenience-items-weekly-v2"], { revalidate: 300 });

export async function getJapanConvenienceItems(options: ConvenienceQuery): Promise<ConvenienceResult> {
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

import "server-only";
import { unstable_cache } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { conveniencePageSize, conveniencePattern, type ConvenienceItem, type ConvenienceQuery } from "@/lib/japanConvenience";

const fields = "id,chain,product_name,price_jpy,release_date,category,product_url,image_url,collected_at";
export type ConvenienceResult = { state: "ready" | "unavailable"; items: ConvenienceItem[]; count: number; page: number; collectedAt: string | null };
const read = unstable_cache(async (options: ConvenienceQuery): Promise<ConvenienceResult> => {
  const db = createSupabasePublicClient();
  if (!db) throw Error("Convenience data unavailable");
  const signal = AbortSignal.timeout(8000);
  async function items(page: number) {
    let query = db!.from("jp_convenience_new_items").select(fields, { count: "exact" });
    if (options.chain) query = query.eq("chain", options.chain);
    if (options.q) query = query.ilike("product_name", conveniencePattern(options.q));
    if (options.sort !== "release") query = query.order("price_jpy", { ascending: options.sort === "price-low", nullsFirst: false });
    return query.order("release_date", { ascending: false, nullsFirst: false })
      .order("collected_at", { ascending: false }).order("id", { ascending: false })
      .range((page - 1) * conveniencePageSize, page * conveniencePageSize - 1).abortSignal(signal);
  }
  const [first, latest] = await Promise.all([
    items(options.page),
    db.from("jp_convenience_new_items").select("collected_at").order("collected_at", { ascending: false }).limit(1).abortSignal(signal).maybeSingle(),
  ]);
  if (first.error || latest.error) throw Error("Convenience query failed");
  const count = first.count ?? 0;
  const page = Math.min(options.page, Math.max(1, Math.ceil(count / conveniencePageSize)));
  const result = page === options.page ? first : await items(page);
  if (result.error) throw Error("Convenience page failed");
  return { state: "ready", items: (result.data ?? []) as ConvenienceItem[], count, page, collectedAt: latest.data?.collected_at ?? null };
}, ["japan-convenience-items-v1"], { revalidate: 300 });

export async function getJapanConvenienceItems(options: ConvenienceQuery): Promise<ConvenienceResult> {
  try { return await read(options); }
  catch { return { state: "unavailable", items: [], count: 0, page: options.page, collectedAt: null }; }
}

import "server-only";
import type { User } from "@supabase/supabase-js";
import { isAdminUser } from "@/lib/admin";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import {
  summarizeChickenQuality,
  summarizeConvenienceQuality,
  type ChickenQualityRow,
  type CollectionQualitySummary,
  type ConvenienceQualityRow,
} from "@/lib/collectionQualityModel";

export type CollectionQualityResult =
  | { state: "forbidden" | "unavailable"; chicken: null; convenience: null }
  | { state: "ready"; chicken: CollectionQualitySummary; convenience: CollectionQualitySummary };

const WINDOW_DAYS = 7;
const ROW_LIMIT = 5000;

export async function getCollectionQuality(user: User | null): Promise<CollectionQualityResult> {
  if (!isAdminUser(user)) return { state: "forbidden", chicken: null, convenience: null };
  const db = createSupabasePublicClient();
  if (!db) return { state: "unavailable", chicken: null, convenience: null };
  const since = new Date(Date.now() - WINDOW_DAYS * 86400000).toISOString();
  const signal = AbortSignal.timeout(8000);
  try {
    const [chicken, convenience] = await Promise.all([
      db.from("chicken_breast_prices")
        .select("collected_at,image_url,shipping_krw,category")
        .gte("collected_at", since)
        .order("collected_at", { ascending: false })
        .limit(ROW_LIMIT)
        .abortSignal(signal),
      db.from("jp_convenience_new_items")
        .select("collected_at,image_url,price_jpy,release_date,chain")
        .gte("collected_at", since)
        .order("collected_at", { ascending: false })
        .limit(ROW_LIMIT)
        .abortSignal(signal),
    ]);
    if (chicken.error || convenience.error) return { state: "unavailable", chicken: null, convenience: null };
    return {
      state: "ready",
      chicken: summarizeChickenQuality((chicken.data ?? []) as ChickenQualityRow[]),
      convenience: summarizeConvenienceQuality((convenience.data ?? []) as ConvenienceQualityRow[]),
    };
  } catch {
    return { state: "unavailable", chicken: null, convenience: null };
  }
}

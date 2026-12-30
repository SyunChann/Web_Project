import "server-only";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { buildDrugstoreCatalogue, type DrugstoreCatalogue, type DrugstoreProductRow } from "@/lib/japanDrugstore";

export type DrugstoreResult =
  | ({ state: "ready" } & DrugstoreCatalogue)
  | { state: "unavailable" };

const fields = "id,name_ko,name_ja,category,spec,image_url,drugstore_offers_current(source,price_jpy,url,collected_at,expires_at)";

/** 공개 RLS를 사용하는 읽기 전용 경로입니다. 서비스 역할 키나 수집 이력은 사용하지 않습니다. */
export async function getJapanDrugstorePrices(): Promise<DrugstoreResult> {
  try {
    const db = createSupabasePublicClient();
    if (!db) return { state: "unavailable" };
    const now = new Date().toISOString();
    const { data, error } = await db.from("drugstore_products")
      .select(fields)
      .eq("is_active", true)
      .gt("drugstore_offers_current.expires_at", now)
      .order("category", { ascending: true })
      .order("id", { ascending: true })
      .abortSignal(AbortSignal.timeout(8000));
    if (error || !Array.isArray(data)) return { state: "unavailable" };
    // LEFT JOIN을 유지해 유효한 오퍼가 없는 상품도 목록에 남깁니다.
    return { state: "ready", ...buildDrugstoreCatalogue(data as DrugstoreProductRow[]) };
  } catch {
    return { state: "unavailable" };
  }
}

import "server-only";
import { unstable_cache } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { readHomeRecord, type HomeEntry, type HomeSource } from "@/data/homeFeed";

const readSelection = unstable_cache(async () => {
  const db = createSupabasePublicClient();
  if (!db) return null;
  const { data, error } = await db.from("home_featured_record").select("source,record_id").eq("singleton", true).abortSignal(AbortSignal.timeout(8000)).maybeSingle();
  if (error) throw Error("Home selection unavailable");
  return data as { source: HomeSource; record_id: string } | null;
}, ["home-featured-selection-v1"], { tags: ["home-featured"], revalidate: 60 });

const readSelected = unstable_cache(readHomeRecord, ["home-featured-record-v1"], {
  tags: ["home-featured", "reviews", "watchlist", "merchandise-reviews", "restaurants", "travel", "drinks"], revalidate: 60,
});
export async function getHomeFeatured(): Promise<HomeEntry | null> {
  try {
    const selection = await readSelection();
    return selection ? await readSelected(selection.source, selection.record_id) : null;
  } catch { return null; }
}

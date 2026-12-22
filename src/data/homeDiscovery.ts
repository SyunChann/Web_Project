import "server-only";
import { unstable_cache } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { homeDiscoveryEntry, type HomeEntry } from "@/data/homeFeed";

const readPool = unstable_cache(async (): Promise<HomeEntry[]> => {
  const db = createSupabasePublicClient();
  if (!db) throw Error("Discovery unavailable");
  const { data, error } = await db.rpc("home_discovery_pool_v1").abortSignal(AbortSignal.timeout(8000));
  if (error || !Array.isArray(data)) throw Error("Discovery unavailable");
  return data.flatMap(item => {
    const entry = homeDiscoveryEntry(item.source, item.record);
    return entry ? [entry] : [];
  });
}, ["home-discovery-pool-v1"], {
  tags: ["reviews", "watchlist", "merchandise-reviews", "restaurants", "travel", "drinks"], revalidate: 60,
});
export async function getHomeDiscovery(): Promise<HomeEntry[]> {
  try { return await readPool(); } catch { return []; }
}

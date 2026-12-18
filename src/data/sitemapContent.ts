import "server-only";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export type SitemapContent = { id: string; updated_at: string };
const batchSize = 1000;
export async function getSitemapContent() {
  const db = createSupabasePublicClient();
  if (!db) return { drinks: [] as SitemapContent[], recipes: [] as SitemapContent[] };
  async function read(table: "drink_posts" | "recipe_posts"): Promise<SitemapContent[]> {
    const items: SitemapContent[] = [];
    let cursor = "";
    while (true) {
      let query = db!.from(table).select("id,updated_at").order("id", { ascending: true }).limit(batchSize);
      if (cursor) query = query.gt("id", cursor);
      const { data, error } = await query.abortSignal(AbortSignal.timeout(8000));
      if (error || !Array.isArray(data) || data.some(row => typeof row.id !== "string" || !row.id || typeof row.updated_at !== "string" || !Number.isFinite(Date.parse(row.updated_at)))) {
        throw Error("Sitemap content unavailable");
      }
      if (!data.length) break;
      const last = data[data.length - 1].id as string;
      if (last <= cursor) throw Error("Sitemap cursor did not advance");
      items.push(...data as SitemapContent[]);
      if (data.length < batchSize) break;
      cursor = last;
    }
    return items;
  }
  const [drinks, recipes] = await Promise.all([read("drink_posts"), read("recipe_posts")]);
  return { drinks, recipes };
}

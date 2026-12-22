import { libraryImage } from "@/lib/libraryImages";
import { isReferenceContent } from "@/lib/referenceContent";
import "server-only";
import { unstable_cache } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { supabaseUrl } from "@/lib/supabase/config";
import { getTravelPostsPage } from "@/data/travel";
import { drinkCategories } from "@/lib/drinks";

export type HomeGroup = "content" | "restaurants" | "travel" | "drinks" | "recipes";
export type HomeEntry = { id: string; href: string; title: string; label: string; group: HomeGroup; image: string | null; rating: number | null; detail: string; createdAt: string; preview?: string };
export type HomeSource = "reviews" | "watchlist" | "merchandise" | "restaurants" | "travel" | "drinks" | "recipes";
type Row = { id: string; title?: string; name?: string; created_at: string; thumbnail?: string | null; rating?: number | null; type?: string; scope?: string; category?: string; kind?: string; images?: string[]; tags?: string[]; trip_title?: string; ingredient_preview?: string };
const sources: HomeSource[] = ["reviews", "watchlist", "merchandise", "restaurants", "travel", "drinks", "recipes"];
const settings = {
  reviews: { table: "reviews", fields: "id,title,created_at,thumbnail,rating,type", tag: "reviews", path: "/reviews", label: "콘텐츠 리뷰", group: "content" },
  watchlist: { table: "watchlist_items", fields: "id,title,created_at,thumbnail,type", tag: "watchlist", path: "/watchlist", label: "기대작", group: "content" },
  merchandise: { table: "merchandise_reviews", fields: "id,title,created_at,thumbnail,rating", tag: "merchandise-reviews", path: "/merchandise", label: "상품 리뷰", group: "content" },
  restaurants: { table: "restaurant_reviews", fields: "id,title,created_at,thumbnail,rating,scope", tag: "restaurants", path: "/restaurants", label: "맛집", group: "restaurants" },
  travel: { table: "travel", fields: "id,title,trip_title,created_at,thumbnail", tag: "travel", path: "/travel", label: "여행", group: "travel" },
  drinks: { table: "drink_posts", fields: "id,name,created_at,images,rating,category,kind", tag: "drinks", path: "/drinks", label: "술 취향", group: "drinks" },
  recipes: { table: "recipe_posts", fields: "", tag: "recipes", path: "/recipes", label: "요리 레시피", group: "recipes" },
} as const;
const typeNames: Record<string, string> = { movie: "영화", anime: "애니메이션", game: "게임", drama: "드라마" };

export function homeThumbnail(value?: string | null): string | null {
  if (!value || value.length > 2048) return null;
  if (/^\/library-images\/[a-z0-9-]+\.(?:jpe?g|png|webp|avif|gif)$/.test(value)) return value;
  if (value.startsWith("/thumbnails/") && !/[\\\u0000-\u001f]/.test(value)) return value;
  try {
    const url = new URL(value);
    const storage = supabaseUrl ? new URL(supabaseUrl) : null;
    // Keep the home lightweight: no Maps SDK or on-demand Place Photo requests.
    const publicSources = new Set(["shared.akamai.steamstatic.com","www.keychron.com","www.kleankanteen.com","www.manduka.com","www.ikea.com","cdn.shopify.com","www.gotokyo.org","www.osakacastle.net","www.kiyomizudera.or.jp","www.bonif.co.kr","onionkr.com","terarosa.com","www.isaac-toast.co.kr"]);
    return url.protocol === "https:" && !url.username && !url.password && ((storage && url.origin === storage.origin && url.pathname.startsWith("/storage/v1/object/public/")) || ((url.hostname === "s4.anilist.co" || publicSources.has(url.hostname)) && !url.port)) ? value : null;
  } catch { return null; }
}
function rowEntry(source: HomeSource, row: Row): HomeEntry {
  const config = settings[source];
  const drinkImage = source === "drinks" && row.images?.[0] && supabaseUrl
    ? `${supabaseUrl}/storage/v1/object/public/drink-photos/${row.images[0].split("/").map(encodeURIComponent).join("/")}` : null;
  const rating = row.rating === null || row.rating === undefined ? null : Number(row.rating);
  return {
    id: `${source}:${row.id}`, href: `${config.path}/${encodeURIComponent(row.id)}`, title: row.trip_title || row.title || row.name || "제목 없는 기록",
    label: source === "restaurants" ? (row.scope === "overseas" ? "해외 맛집" : "국내 맛집") : config.label, group: config.group,
    image: homeThumbnail(drinkImage || row.thumbnail || libraryImage(row.id)), rating: !isReferenceContent(row) && Number.isFinite(rating) && !(source === "drinks" && row.kind === "curious") ? rating : null,
    detail: source === "drinks" ? [drinkCategories[row.category as keyof typeof drinkCategories] || "기타", row.kind === "curious" ? "궁금한 술" : "마신 술 리뷰"].join(" · ") : typeNames[row.type || ""] || "",
    createdAt: row.created_at, preview: row.ingredient_preview,
  };
}
async function loadSource(source: HomeSource): Promise<HomeEntry[]> {
  if (source === "recipes") {
    const client = createSupabasePublicClient();
    if (!client) throw Error("Home recipes unavailable");
    const { data, error } = await client.rpc("recipe_list_page_v1", { p_query: "", p_category: "", p_page: 1 }).abortSignal(AbortSignal.timeout(8000));
    if (error || !Array.isArray(data?.items)) throw Error("Home recipes unavailable");
    return (data.items as Row[]).slice(0, 3).map(row => rowEntry(source, row));
  }
  if (source === "travel") {
    // Reuse the existing grouped list so one itinerary does not occupy several rows.
    const result = await getTravelPostsPage({ scope: "overseas", sort: "created-desc", page: 1 });
    if (result.error) throw Error("Home travel unavailable");
    return result.items.slice(0, 3).map(({ travel }) => ({ id: `travel:${travel.id}`, href: `/travel/${encodeURIComponent(travel.id)}`, title: travel.tripTitle || travel.title, label: "해외여행", group: "travel", image: homeThumbnail(travel.thumbnail), rating: null, detail: "여행 기록", createdAt: travel.createdAt }));
  }
  const client = createSupabasePublicClient();
  if (!client) throw Error("Home source unavailable");
  const config = settings[source];
  const { data, error } = await client.from(config.table).select(config.fields).order("created_at", { ascending: false }).order("id").limit(3).abortSignal(AbortSignal.timeout(8000));
  if (error || !data) throw Error("Home source unavailable");
  return (data as unknown as Row[]).map((row) => rowEntry(source, row));
}
const reads = Object.fromEntries(sources.map((source) => [source, unstable_cache(() => loadSource(source), [`home-feed-v2-${source}`], { revalidate: 60, tags: [settings[source].tag] })])) as Record<HomeSource, () => Promise<HomeEntry[]>>;
export async function getHomeFeed() {
  const results = await Promise.allSettled(sources.map((source) => reads[source]()));
  const entries = results.flatMap((result) => result.status === "fulfilled" ? result.value : [])
    .filter((entry) => Number.isFinite(Date.parse(entry.createdAt)))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id.localeCompare(b.id));
  return { entries, partial: results.some((result) => result.status === "rejected") };
}

export async function readHomeRecord(source: HomeSource, id: string): Promise<HomeEntry | null> {
  if (source === "recipes" || !id || id.length > 200) return null;
  const client = createSupabasePublicClient();
  if (!client) throw Error("Home record unavailable");
  const config = settings[source];
  const { data, error } = await client.from(config.table).select(config.fields).eq("id", id).abortSignal(AbortSignal.timeout(8000)).maybeSingle();
  if (error) throw Error("Home record unavailable");
  if (!data) return null;
  const row = data as unknown as Row;
  if (typeof row.id !== "string" || typeof row.created_at !== "string") throw Error("Invalid home record");
  const entry = rowEntry(source, row);
  return Number.isFinite(Date.parse(entry.createdAt)) ? entry : null;
}

export function homeDiscoveryEntry(source: unknown, value: unknown): HomeEntry | null {
  if (typeof source !== "string" || !sources.includes(source as HomeSource) || source === "recipes" || !value || typeof value !== "object") return null;
  const row = value as Row;
  if (typeof row.id !== "string" || typeof row.created_at !== "string" || !Number.isFinite(Date.parse(row.created_at))) return null;
  return rowEntry(source as HomeSource, row);
}
